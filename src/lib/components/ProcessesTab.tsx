'use client';

import { RefObject } from 'react';

interface Process {
  name?: string;
  command?: string;
  status?: string;
  pid?: string;
}

interface ProcessesTabProps {
  processes: Process[];
  selectedProcessId: string | null;
  processLogs: string[];
  isStreamingLogs: boolean;
  logsEndRef: RefObject<HTMLDivElement | null>;
  onProcessSelect: (processId: string) => void;
  onStartDevServer: () => void;
  onStopProcess: (pid: string) => void;
  onKillProcess: (pid: string) => void;
}

export function ProcessesTab({
  processes,
  selectedProcessId,
  processLogs,
  isStreamingLogs,
  logsEndRef,
  onProcessSelect,
  onStartDevServer,
  onStopProcess,
  onKillProcess,
}: ProcessesTabProps) {
  const getStatusIndicator = (status?: string) => {
    if (status === 'running') {
      return <span className="inline-block w-4 h-4 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: 'var(--primary)', borderTopColor: 'transparent' }} />;
    }
    if (status === 'completed') {
      return <span style={{ color: 'var(--success)' }}>●</span>;
    }
    return <span style={{ color: 'var(--error)' }}>●</span>;
  };

  const getStatusEmoji = (status?: string) => {
    if (status === 'running') return '⏳';
    if (status === 'completed') return '🟢';
    return '🔴';
  };

  const sortedProcesses = [...processes].sort((a, b) => {
    if (a.status === 'running' && b.status !== 'running') return -1;
    if (a.status !== 'running' && b.status === 'running') return 1;
    const pidA = a.pid ? parseInt(a.pid, 10) : 0;
    const pidB = b.pid ? parseInt(b.pid, 10) : 0;
    return pidA - pidB;
  });

  return (
    <div className="h-full flex flex-col p-6" style={{ background: 'var(--background)', overflow: 'auto' }}>
      <div className="rounded-xl p-6 flex-1 flex flex-col" style={{ border: '1px solid var(--border)', background: 'var(--secondary)' }}>
        {/* Controls */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <select
              value={selectedProcessId || ''}
              onChange={(e) => onProcessSelect(e.target.value)}
              className="px-4 py-2 rounded-xl text-sm min-w-[250px]"
              style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }}
            >
              <option value="">Select a process...</option>
              {sortedProcesses.map((process) => (
                <option key={process.pid} value={process.pid || ''}>
                  {getStatusEmoji(process.status)} {process.name || 'Unnamed'} (PID: {process.pid})
                </option>
              ))}
            </select>

            <button
              onClick={onStartDevServer}
              className="px-4 py-2 rounded-xl text-sm font-medium transition-all"
              style={{ background: 'var(--success)', color: 'white' }}
            >
              ▶ Start
            </button>

            <button
              onClick={() => selectedProcessId && onStopProcess(selectedProcessId)}
              disabled={!selectedProcessId}
              className="px-4 py-2 rounded-xl text-sm font-medium transition-all disabled:opacity-50"
              style={{ background: 'var(--warning)', color: 'white' }}
            >
              ⏹ Stop
            </button>

            <button
              onClick={() => selectedProcessId && onKillProcess(selectedProcessId)}
              disabled={!selectedProcessId}
              className="px-4 py-2 rounded-xl text-sm font-medium transition-all disabled:opacity-50"
              style={{ background: 'var(--error)', color: 'white' }}
            >
              ✕ Kill
            </button>
          </div>
        </div>

        {/* Process Details */}
        {selectedProcessId && sortedProcesses.find((p) => p.pid === selectedProcessId) && (
          <div className="mb-4 p-4 rounded-xl" style={{ background: 'var(--muted)' }}>
            {(() => {
              const process = sortedProcesses.find((p) => p.pid === selectedProcessId);
              return process ? (
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      {getStatusIndicator(process.status)}
                      <span className="font-medium">{process.name}</span>
                      <span className="text-xs px-2 py-1 rounded-lg" style={{ background: 'var(--background)', color: 'var(--muted-foreground)' }}>
                        {process.status}
                      </span>
                    </div>
                    <div className="text-sm mt-1 text-muted-foreground font-mono">{process.command}</div>
                  </div>
                  <div className="text-sm font-mono text-muted-foreground">PID: {process.pid}</div>
                </div>
              ) : null;
            })()}
          </div>
        )}

        {/* Logs */}
        <div className="flex-1 flex flex-col min-h-0">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-medium text-muted-foreground">Logs Output</h4>
            {isStreamingLogs && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <div className="h-2 w-2 rounded-full animate-pulse" style={{ background: 'var(--success)' }} />
                Streaming...
              </div>
            )}
          </div>

          <div
            className="flex-1 overflow-auto rounded-xl p-4 font-mono text-xs"
            style={{ background: '#0d0d12', color: 'var(--foreground)', border: '1px solid var(--border)', minHeight: '200px' }}
          >
            {processLogs.length === 0 ? (
              <div className="text-muted-foreground">{selectedProcessId ? 'No logs yet...' : 'Select a process to view logs'}</div>
            ) : (
              <>
                {processLogs.map((log, index) => (
                  <div key={index} className="whitespace-pre-wrap break-all">
                    {log}
                  </div>
                ))}
                <div ref={logsEndRef} />
              </>
            )}
          </div>
        </div>

        {/* Empty State */}
        {processes.length === 0 && (
          <div className="text-center py-8">
            <p className="text-lg text-muted-foreground mb-4">No processes running</p>
            <button
              onClick={onStartDevServer}
              className="px-6 py-3 rounded-xl flex items-center mx-auto gap-2 font-medium"
              style={{ background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)', color: 'white' }}
            >
              ▶ Start Dev Server
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

