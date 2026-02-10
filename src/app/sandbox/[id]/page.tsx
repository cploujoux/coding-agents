'use client';

import { Chatbot } from '@/lib/components/Chatbot';
import { CodeViewerTab } from '@/lib/components/CodeViewerTab';
import { PreviewTab } from '@/lib/components/PreviewTab';
import { ProcessesTab } from '@/lib/components/ProcessesTab';
import { QRCodeModal } from '@/lib/components/QRCodeModal';
import { TerminalTab } from '@/lib/components/TerminalTab';
import { Framework, FrameworkConfig, FRAMEWORKS } from '@/lib/sandboxes';
import { SandboxInstance } from '@blaxel/core';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { useEffect, useRef, useState } from 'react';

interface Process {
  name?: string;
  command?: string;
  status?: string;
  pid?: string;
}

interface BlaxelSandbox {
  metadata: { name: string; labels?: Record<string, string> };
  status: 'DELETING' | 'FAILED' | 'DEACTIVATING' | 'DEPLOYING' | 'DEPLOYED';
}

export default function SandboxPage({ params }: { params: Promise<{ id: string }> }) {
  const [sandbox, setSandbox] = useState<BlaxelSandbox | null>(null);
  const [sandboxInstance, setSandboxInstance] = useState<SandboxInstance | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [sessionUrl, setSessionUrl] = useState<string | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [processes, setProcesses] = useState<Process[]>([]);
  const [framework, setFramework] = useState<Framework>('nextjs');
  const [frameworkConfig, setFrameworkConfig] = useState<FrameworkConfig>(FRAMEWORKS.nextjs);
  const [error, setError] = useState<string | null>(null);
  const [isLoadingSandbox, setIsLoadingSandbox] = useState<boolean>(false);
  const [isPreviewLoading, setIsPreviewLoading] = useState<boolean>(true);
  const [selectedProcessId, setSelectedProcessId] = useState<string | null>(null);
  const [processLogs, setProcessLogs] = useState<string[]>([]);
  const [isStreamingLogs, setIsStreamingLogs] = useState<boolean>(false);
  const [isQRCodeModalOpen, setIsQRCodeModalOpen] = useState<boolean>(false);

  const logStreamRef = useRef<{ close: () => void } | null>(null);
  const logsEndRef = useRef<HTMLDivElement>(null);
  const hasFetchedRef = useRef<boolean>(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const router = useRouter();
  const searchParams = useSearchParams();

  const validTabs = ['preview', 'processes', 'code', 'terminal'] as const;
  type TabType = typeof validTabs[number];
  const tabFromUrl = searchParams.get('tab') as TabType | null;
  const activeTab: TabType = tabFromUrl && validTabs.includes(tabFromUrl) ? tabFromUrl : 'preview';

  const setActiveTab = (tab: TabType) => {
    const currentParams = new URLSearchParams(searchParams.toString());
    currentParams.set('tab', tab);
    router.replace(`?${currentParams.toString()}`, { scroll: false });
  };

  useEffect(() => {
    if (!hasFetchedRef.current && !isLoadingSandbox) {
      hasFetchedRef.current = true;
      fetchSandbox();
    }
  }, [isLoadingSandbox]); // eslint-disable-line react-hooks/exhaustive-deps

  async function refreshPreview() {
    if (!previewUrl) return;
    setIsPreviewLoading(true);
    try {
      const res = await fetch(previewUrl, { method: 'GET' });
      if (res.ok) {
        setIsPreviewLoading(false);
      } else {
        setTimeout(refreshPreview, 1000);
      }
    } catch {
      setIsPreviewLoading(true);
    }
  }

  useEffect(() => {
    if (previewUrl) {
      refreshPreview();
    }
  }, [previewUrl]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const devProcess = processes.find((p) => p.name === 'dev-server');
    if (devProcess?.status === 'starting') {
      setIsPreviewLoading(true);
    }
  }, [processes]);

  async function fetchSandbox() {
    if (isLoadingSandbox) return;
    setIsLoadingSandbox(true);
    setError(null);
    setIsPreviewLoading(true);

    try {
      const { id } = await params;
      const res = await fetch(`/api/sandboxes/${id}`);

      if (!res.ok) throw new Error('Failed to fetch sandbox');

      const data = await res.json();
      setSandbox({ metadata: data.metadata, status: data.status });

      // Set framework info
      const fw = (data.framework as Framework) || 'nextjs';
      setFramework(fw);
      setFrameworkConfig(data.config || FRAMEWORKS[fw]);

      try {
        const instance = await SandboxInstance.fromSession(data.session);
        setPreviewUrl(data.preview_url);
        setSessionUrl(data.session.url);
        setSessionToken(data.session.token);
        setSandboxInstance(instance);

        const processList = await instance.process.list();
        setProcesses(processList);
      } catch (err) {
        console.error('Sandbox initialization error:', err);
        setError(`Failed to initialize sandbox: ${err instanceof Error ? err.message : 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error fetching sandbox:', error);
      setError(`Failed to fetch sandbox: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  }

  async function stopProcess(processId: string | undefined) {
    if (!sandboxInstance || !processId) return;
    try {
      await sandboxInstance.process.stop(processId);
      setProcesses(await sandboxInstance.process.list());
    } catch (error) {
      console.error(`Error stopping process ${processId}:`, error);
    }
  }

  async function killProcess(processId: string | undefined) {
    if (!sandboxInstance || !processId) return;
    try {
      await sandboxInstance.process.kill(processId);
      setProcesses(await sandboxInstance.process.list());
    } catch (error) {
      console.error(`Error killing process ${processId}:`, error);
    }
  }

  async function startDevServer() {
    if (!sandboxInstance) return;
    try {
      await sandboxInstance.process.exec({
        name: 'dev-server',
        command: frameworkConfig.devCommand,
        workingDir: frameworkConfig.workingDir,
        waitForPorts: [frameworkConfig.port],
      });
      setProcesses(await sandboxInstance.process.list());
    } catch (error) {
      console.error('Error starting dev server:', error);
    }
  }

  const backToList = () => router.push('/');

  const handleProcessSelection = (processId: string) => {
    if (logStreamRef.current) {
      logStreamRef.current.close();
      logStreamRef.current = null;
    }

    setSelectedProcessId(processId);
    setProcessLogs([]);

    if (processId && sandboxInstance?.process?.streamLogs) {
      setIsStreamingLogs(true);
      try {
        const stream = sandboxInstance.process.streamLogs(processId, {
          onLog: (log: string) => {
            const lines = log.split('\n').filter((line) => line.trim());
            if (lines.length > 0) {
              setProcessLogs((prev) => [...prev, ...lines]);
            }
          },
        });
        logStreamRef.current = stream;
      } catch (error) {
        console.error('Error streaming logs:', error);
        setIsStreamingLogs(false);
      }
    }
  };

  useEffect(() => {
    return () => {
      if (logStreamRef.current) {
        logStreamRef.current.close();
        logStreamRef.current = null;
      }
    };
  }, [activeTab]);

  useEffect(() => {
    if (sandboxInstance) {
      const refreshProcesses = async () => {
        try {
          setProcesses(await sandboxInstance.process.list());
        } catch (error) {
          console.error('Error fetching processes:', error);
        }
      };
      refreshProcesses();
      if (activeTab === 'processes') {
        const interval = setInterval(refreshProcesses, 2000);
        return () => clearInterval(interval);
      }
    }
  }, [activeTab, sandboxInstance]);

  useEffect(() => {
    if (logsEndRef.current && activeTab === 'processes') {
      const logContainer = logsEndRef.current.closest('.overflow-auto');
      if (logContainer) {
        logContainer.scrollTop = logContainer.scrollHeight;
      }
    }
  }, [processLogs, activeTab]);

  const tabs = [
    { id: 'preview', label: 'Preview', icon: '👁' },
    { id: 'processes', label: 'Processes', icon: '⚙️' },
    { id: 'code', label: 'Code', icon: '📝' },
    { id: 'terminal', label: 'Terminal', icon: '💻' },
  ] as const;

  return (
    <div className="min-h-screen font-sans" style={{ background: 'var(--background)', color: 'var(--foreground)' }}>
      {loading ? (
        <div className="flex items-center justify-center min-h-screen">
          <div className="flex flex-col items-center">
            <div
              className="h-16 w-16 rounded-full border-4 animate-spin mb-4"
              style={{
                borderColor: 'var(--border)',
                borderTopColor: 'var(--primary)',
                borderRightColor: 'transparent',
                borderBottomColor: 'var(--accent)',
                borderLeftColor: 'transparent',
              }}
            />
            <p className="text-lg font-medium gradient-text">Loading project...</p>
          </div>
        </div>
      ) : error ? (
        <div className="flex items-center justify-center min-h-screen">
          <div className="max-w-md p-8 rounded-2xl text-center" style={{ background: 'var(--secondary)', border: '1px solid var(--border)' }}>
            <div className="text-5xl mb-4">😕</div>
            <h2 className="text-xl font-bold mb-2">Error Loading Project</h2>
            <p className="text-muted-foreground mb-6">{error}</p>
            <div className="flex justify-center gap-4">
              <button
                onClick={() => {
                  setError(null);
                  hasFetchedRef.current = false;
                  fetchSandbox();
                }}
                className="px-4 py-2 rounded-xl font-medium"
                style={{ background: 'var(--primary)', color: 'white' }}
              >
                Try Again
              </button>
              <button onClick={backToList} className="px-4 py-2 rounded-xl font-medium" style={{ color: 'var(--muted-foreground)' }}>
                Back to List
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-3 h-screen">
          {/* Left Sidebar */}
          <div className="col-span-1 p-6 flex flex-col h-full overflow-hidden" style={{ background: 'var(--secondary)', borderRight: '1px solid var(--border)' }}>
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3">
                <span className="text-3xl">{frameworkConfig.icon}</span>
                <div>
                  <h1 className="text-xl font-bold gradient-text">{sandbox?.metadata?.name || 'Project'}</h1>
                  <p className="text-xs text-muted-foreground">{frameworkConfig.displayName}</p>
                </div>
              </div>
              <button onClick={backToList} className="px-3 py-1.5 rounded-lg text-sm transition-all hover:bg-white/5" style={{ color: 'var(--muted-foreground)' }}>
                ← Back
              </button>
            </div>

            {/* Chatbot */}
            <div className="flex-grow mb-4 overflow-hidden">
              {sandbox && <Chatbot sandboxName={sandbox?.metadata?.name ?? 'unknown'} className="h-full" />}
            </div>

            {/* Info Cards */}
            <div className="space-y-3">
              <div className="p-3 rounded-xl" style={{ background: 'var(--muted)', border: '1px solid var(--border)' }}>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">Status</span>
                  <span
                    className="text-xs px-2 py-0.5 rounded-lg"
                    style={{
                      background: sandbox?.status === 'DEPLOYED' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                      color: sandbox?.status === 'DEPLOYED' ? 'var(--success)' : 'var(--warning)',
                    }}
                  >
                    {sandbox?.status}
                  </span>
                </div>
              </div>

              {previewUrl && (
                <div className="p-3 rounded-xl" style={{ background: 'var(--muted)', border: '1px solid var(--border)' }}>
                  <div className="text-xs text-muted-foreground mb-1">Preview URL</div>
                  <a
                    href={previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm truncate block hover:underline"
                    style={{ color: 'var(--primary)' }}
                  >
                    Open in new tab →
                  </a>
                </div>
              )}

              {/* QR Code button for Expo */}
              {framework === 'expo' && previewUrl && sessionToken && (
                <button
                  onClick={() => setIsQRCodeModalOpen(true)}
                  className="w-full p-3 rounded-xl flex items-center justify-center gap-2 transition-all hover:opacity-90"
                  style={{
                    background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)',
                    color: 'white',
                  }}
                >
                  <span>📱</span>
                  <span className="text-sm font-medium">Open on Device (QR Code)</span>
                </button>
              )}
            </div>
          </div>

          {/* Right Content */}
          <div className="col-span-2 flex flex-col h-full overflow-hidden" style={{ background: 'var(--background)' }}>
            {/* Tab Navigation */}
            <div className="flex px-4 pt-4 gap-2" style={{ background: 'var(--background)' }}>
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className="px-4 py-2 rounded-t-xl font-medium transition-all flex items-center gap-2"
                  style={{
                    background: activeTab === tab.id ? 'var(--secondary)' : 'transparent',
                    color: activeTab === tab.id ? 'var(--foreground)' : 'var(--muted-foreground)',
                    borderTop: activeTab === tab.id ? '2px solid var(--primary)' : '2px solid transparent',
                  }}
                >
                  <span>{tab.icon}</span>
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-hidden rounded-tl-xl" style={{ background: 'var(--secondary)' }}>
              {activeTab === 'preview' ? (
                <PreviewTab previewUrl={previewUrl} isPreviewLoading={isPreviewLoading} iframeRef={iframeRef} onRefresh={refreshPreview} />
              ) : activeTab === 'processes' ? (
                <ProcessesTab
                  processes={processes}
                  selectedProcessId={selectedProcessId}
                  processLogs={processLogs}
                  isStreamingLogs={isStreamingLogs}
                  logsEndRef={logsEndRef}
                  onProcessSelect={handleProcessSelection}
                  onStartDevServer={startDevServer}
                  onStopProcess={stopProcess}
                  onKillProcess={killProcess}
                />
              ) : activeTab === 'code' ? (
                <CodeViewerTab sandboxInstance={sandboxInstance} initialPath={frameworkConfig.workingDir} />
              ) : (
                <TerminalTab sessionUrl={sessionUrl} sessionToken={sessionToken} />
              )}
            </div>
          </div>
        </div>
      )}

      {/* QR Code Modal for Expo */}
      {previewUrl && sessionToken && (
        <QRCodeModal
          isOpen={isQRCodeModalOpen}
          onClose={() => setIsQRCodeModalOpen(false)}
          previewUrl={previewUrl}
          sessionToken={sessionToken}
        />
      )}
    </div>
  );
}

