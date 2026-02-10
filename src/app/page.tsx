'use client'

import { ArrowTopRightOnSquareIcon, TrashIcon, PlusIcon } from '@heroicons/react/24/outline';
import { useRouter } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";
import { Framework, FRAMEWORKS } from "@/lib/sandboxes";

interface BlaxelSandbox {
  metadata: {
    name: string;
    labels?: Record<string, string>;
  };
  status: 'DELETING' | 'FAILED' | 'DEACTIVATING' | 'DEPLOYING' | 'DEPLOYED';
}

export default function Home() {
  const [loading, setLoading] = useState<boolean>(true);
  const [sandboxes, setSandboxes] = useState<BlaxelSandbox[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [selectedFramework, setSelectedFramework] = useState<Framework>('nextjs');
  const [isCreating, setIsCreating] = useState<boolean>(false);
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const router = useRouter();
  const firstFetchDone = useRef(false);

  function generateRandomName(): string {
    const adjectives = ['swift', 'bright', 'cool', 'fast', 'neat', 'bold', 'calm', 'deep', 'warm', 'wise'];
    const nouns = ['app', 'hub', 'lab', 'box', 'dev', 'kit', 'pod', 'web', 'api', 'pro'];
    const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
    const noun = nouns[Math.floor(Math.random() * nouns.length)];
    const num = Math.floor(Math.random() * 1000);
    return `${adj}-${noun}-${num}`;
  }

  useEffect(() => {
    fetchSandboxes(true).then(() => { firstFetchDone.current = true; });
    const interval = setInterval(() => {
      fetchSandboxes(false);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  async function fetchSandboxes(showLoading = false) {
    if (showLoading) setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/sandboxes');
      if (!res.ok) throw new Error('Failed to fetch sandboxes');
      const data = await res.json();
      setSandboxes(data.sandboxes || []);
    } catch (error) {
      console.error("Error fetching sandboxes:", error);
      setError(`Failed to fetch sandboxes: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      if (showLoading) setLoading(false);
    }
  }

  async function createSandbox(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setIsCreating(true);
    setError(null);

    try {
      const randomName = generateRandomName();
      const res = await fetch('/api/sandboxes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: randomName,
          framework: selectedFramework,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to create sandbox');
      }

      const data = await res.json();
      setShowCreateModal(false);
      router.push(`/sandbox/${encodeURIComponent(data.sandboxName)}`);
    } catch (error) {
      console.error("Error creating sandbox:", error);
      setError(`Failed to create sandbox: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsCreating(false);
    }
  }

  async function deleteSandbox(name: string) {
    if (!confirm('Are you sure you want to delete this project?')) return;

    setError(null);
    try {
      const res = await fetch(`/api/sandboxes/${encodeURIComponent(name)}`, { method: 'DELETE' });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to delete sandbox');
      }
      await fetchSandboxes();
    } catch (error) {
      console.error("Error deleting sandbox:", error);
      setError(`Failed to delete sandbox: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  function openSandbox(name: string) {
    router.push(`/sandbox/${encodeURIComponent(name)}`);
  }

  function getFrameworkIcon(framework?: string): string {
    if (framework && framework in FRAMEWORKS) {
      return FRAMEWORKS[framework as Framework].icon;
    }
    return '📦';
  }

  function getFrameworkName(framework?: string): string {
    if (framework && framework in FRAMEWORKS) {
      return FRAMEWORKS[framework as Framework].displayName;
    }
    return 'Unknown';
  }

  return (
    <main className="min-h-screen p-8" style={{ background: 'var(--background)' }}>
      {/* Background decoration */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-accent/5 rounded-full blur-3xl" />
      </div>

      <div className="max-w-6xl mx-auto relative z-10">
        {/* Header */}
        <div className="flex justify-between items-center mb-12">
          <div>
            <h1 className="text-4xl font-bold gradient-text mb-2">Coding Agent</h1>
            <p className="text-muted-foreground">Build and preview multi-framework projects with AI assistance</p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-6 py-3 rounded-xl font-medium transition-all duration-300 hover:scale-105"
            style={{
              background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)',
              color: 'white',
              boxShadow: 'var(--glow-primary)',
            }}
          >
            <PlusIcon className="h-5 w-5" />
            New Project
          </button>
        </div>

        {error && (
          <div className="px-4 py-3 rounded-xl mb-6" style={{ background: 'rgba(244, 63, 94, 0.1)', border: '1px solid var(--error)', color: 'var(--error)' }}>
            {error}
          </div>
        )}

        {/* Framework Selection Cards */}
        <div className="mb-12">
          <h2 className="text-xl font-semibold mb-6 text-foreground">Choose a Framework</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {(Object.keys(FRAMEWORKS) as Framework[]).map((fw) => {
              const config = FRAMEWORKS[fw];
              return (
                <button
                  key={fw}
                  onClick={() => {
                    setSelectedFramework(fw);
                    setShowCreateModal(true);
                  }}
                  className="framework-card p-6 rounded-2xl text-left transition-all duration-300 cursor-pointer"
                  style={{
                    background: 'var(--secondary)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div className="text-4xl mb-4">{config.icon}</div>
                  <h3 className="text-lg font-semibold text-foreground mb-1">{config.displayName}</h3>
                  <p className="text-sm text-muted-foreground">{config.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Projects List */}
        <div>
          <h2 className="text-xl font-semibold mb-6 text-foreground">Your Projects</h2>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="w-12 h-12 rounded-full border-4 animate-spin mb-4" style={{ borderColor: 'var(--border)', borderTopColor: 'var(--primary)' }} />
              <p className="text-muted-foreground">Loading projects...</p>
            </div>
          ) : sandboxes.length === 0 ? (
            <div className="text-center py-16 rounded-2xl" style={{ background: 'var(--secondary)', border: '1px solid var(--border)' }}>
              <div className="text-5xl mb-4">🚀</div>
              <p className="text-muted-foreground mb-4">No projects yet. Create your first one!</p>
              <button
                onClick={() => setShowCreateModal(true)}
                className="px-6 py-2 rounded-xl font-medium transition-all"
                style={{ background: 'var(--primary)', color: 'white' }}
              >
                Create Project
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sandboxes.map((sandbox) => (
                <div
                  key={sandbox.metadata?.name}
                  className="card-hover p-5 rounded-2xl cursor-pointer group"
                  style={{ background: 'var(--secondary)', border: '1px solid var(--border)' }}
                  onClick={() => sandbox.status === 'DEPLOYED' && openSandbox(sandbox.metadata?.name)}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{getFrameworkIcon(sandbox.metadata?.labels?.framework)}</span>
                      <div>
                        <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">
                          {sandbox.metadata?.name}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          {getFrameworkName(sandbox.metadata?.labels?.framework)}
                        </p>
                      </div>
                    </div>
                    <span
                      className="px-2 py-1 rounded-lg text-xs font-medium"
                      style={{
                        background: sandbox.status === 'DEPLOYED' ? 'rgba(16, 185, 129, 0.1)' :
                          sandbox.status === 'DEPLOYING' ? 'rgba(245, 158, 11, 0.1)' :
                            'rgba(244, 63, 94, 0.1)',
                        color: sandbox.status === 'DEPLOYED' ? 'var(--success)' :
                          sandbox.status === 'DEPLOYING' ? 'var(--warning)' :
                            'var(--error)',
                      }}
                    >
                      {sandbox.status}
                    </span>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        sandbox.status === 'DEPLOYED' && openSandbox(sandbox.metadata?.name);
                      }}
                      className={`icon-btn ${sandbox.status !== 'DEPLOYED' ? 'opacity-50 cursor-not-allowed' : ''}`}
                      disabled={sandbox.status !== 'DEPLOYED'}
                      title="Open"
                    >
                      <ArrowTopRightOnSquareIcon className="h-5 w-5" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteSandbox(sandbox.metadata?.name);
                      }}
                      className="icon-btn"
                      title="Delete"
                    >
                      <TrashIcon className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0, 0, 0, 0.8)' }}>
          <div
            className="w-full max-w-lg rounded-2xl p-6"
            style={{ background: 'var(--secondary)', border: '1px solid var(--border)' }}
          >
            <h2 className="text-2xl font-bold mb-6 text-foreground">Create New Project</h2>

            <form onSubmit={createSandbox}>
              {/* Framework Selector */}
              <div className="mb-6">
                <label className="block text-sm font-medium mb-3 text-muted-foreground">Framework</label>
                <div className="grid grid-cols-2 gap-3">
                  {(Object.keys(FRAMEWORKS) as Framework[]).map((fw) => {
                    const config = FRAMEWORKS[fw];
                    return (
                      <button
                        key={fw}
                        type="button"
                        onClick={() => setSelectedFramework(fw)}
                        className="p-4 rounded-xl text-left transition-all"
                        style={{
                          background: selectedFramework === fw ? 'rgba(99, 102, 241, 0.1)' : 'var(--muted)',
                          border: selectedFramework === fw ? '2px solid var(--primary)' : '2px solid transparent',
                        }}
                      >
                        <span className="text-2xl mr-2">{config.icon}</span>
                        <span className="font-medium text-foreground">{config.displayName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-6 py-2 rounded-xl font-medium transition-all"
                  style={{ color: 'var(--muted-foreground)' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="px-6 py-2 rounded-xl font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{
                    background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)',
                    color: 'white',
                  }}
                >
                  {isCreating ? 'Creating...' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

