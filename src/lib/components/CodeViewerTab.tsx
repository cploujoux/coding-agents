'use client';

import { SandboxInstance } from '@blaxel/core';
import { useEffect, useState } from 'react';

interface FileSystemItem {
  name: string;
  path: string;
  type: 'file' | 'directory';
  size?: number;
}

interface CodeViewerTabProps {
  sandboxInstance: SandboxInstance | null;
  initialPath?: string;
}

export function CodeViewerTab({ sandboxInstance, initialPath = '/app' }: CodeViewerTabProps) {
  const [currentPath, setCurrentPath] = useState<string>(initialPath);
  const [items, setItems] = useState<FileSystemItem[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState<string>('');
  const [editedContent, setEditedContent] = useState<string>('');
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadDirectory = async (path: string) => {
    if (!sandboxInstance) return;
    setLoading(true);
    setError(null);
    try {
      const result = await sandboxInstance.fs.ls(path);
      const itemList: FileSystemItem[] = [];

      if (result.subdirectories) {
        result.subdirectories.forEach((dir) => {
          itemList.push({
            name: dir.name || '',
            path: dir.path || `${path}/${dir.name}`,
            type: 'directory',
          });
        });
      }

      if (result.files) {
        result.files.forEach((file) => {
          itemList.push({
            name: file.name || '',
            path: file.path || `${path}/${file.name}`,
            type: 'file',
            size: file.size,
          });
        });
      }

      itemList.sort((a, b) => {
        if (a.type === 'directory' && b.type === 'file') return -1;
        if (a.type === 'file' && b.type === 'directory') return 1;
        return a.name.localeCompare(b.name);
      });

      setItems(itemList);
      setCurrentPath(path);
    } catch (err) {
      setError(`Failed to load directory: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const loadFile = async (path: string) => {
    if (!sandboxInstance) return;
    setLoading(true);
    setError(null);
    setIsEditing(false);
    try {
      const content = await sandboxInstance.fs.read(path);
      setFileContent(content);
      setEditedContent(content);
      setSelectedFile(path);
    } catch (err) {
      setError(`Failed to load file: ${err instanceof Error ? err.message : 'Unknown error'}`);
      setFileContent('');
      setEditedContent('');
    } finally {
      setLoading(false);
    }
  };

  const saveFile = async () => {
    if (!sandboxInstance || !selectedFile) return;
    setIsSaving(true);
    setError(null);
    setSuccessMessage(null);
    try {
      await sandboxInstance.fs.write(selectedFile, editedContent);
      setFileContent(editedContent);
      setIsEditing(false);
      setSuccessMessage('File saved!');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(`Failed to save: ${err instanceof Error ? err.message : 'Unknown error'}`);
      setTimeout(() => setError(null), 5000);
    } finally {
      setIsSaving(false);
    }
  };

  const cancelEdit = () => {
    setEditedContent(fileContent);
    setIsEditing(false);
  };

  const hasUnsavedChanges = () => isEditing && editedContent !== fileContent;

  const handleItemClick = async (item: FileSystemItem) => {
    if (hasUnsavedChanges()) {
      if (!window.confirm('Discard unsaved changes?')) return;
    }
    if (item.type === 'directory') {
      await loadDirectory(item.path);
      setSelectedFile(null);
      setFileContent('');
      setEditedContent('');
      setIsEditing(false);
    } else {
      await loadFile(item.path);
    }
  };

  const navigateUp = () => {
    if (hasUnsavedChanges() && !window.confirm('Discard unsaved changes?')) return;
    const segments = currentPath.split('/').filter(Boolean);
    segments.pop();
    const parentPath = segments.length > 0 ? '/' + segments.join('/') : '/';
    loadDirectory(parentPath);
    setSelectedFile(null);
    setFileContent('');
    setEditedContent('');
    setIsEditing(false);
  };

  const getFileLanguage = (filename: string): string => {
    const ext = filename.split('.').pop()?.toLowerCase();
    const languageMap: Record<string, string> = {
      js: 'javascript',
      jsx: 'javascript',
      ts: 'typescript',
      tsx: 'typescript',
      json: 'json',
      css: 'css',
      html: 'html',
      md: 'markdown',
      astro: 'astro',
      vue: 'vue',
      svelte: 'svelte',
    };
    return languageMap[ext || ''] || 'text';
  };

  useEffect(() => {
    if (sandboxInstance) {
      loadDirectory(currentPath);
    }
  }, [sandboxInstance]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEditing && (e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        saveFile();
      }
      if (isEditing && e.key === 'Escape') {
        e.preventDefault();
        cancelEdit();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isEditing, editedContent]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!sandboxInstance) {
    return (
      <div className="h-full flex items-center justify-center text-muted-foreground" style={{ background: 'var(--background)' }}>
        Sandbox not available
      </div>
    );
  }

  return (
    <div className="h-full flex" style={{ background: 'var(--background)' }}>
      {/* File Explorer */}
      <div className="w-72 flex flex-col" style={{ borderRight: '1px solid var(--border)', background: 'var(--secondary)' }}>
        <div className="p-3 flex items-center gap-2" style={{ borderBottom: '1px solid var(--border)' }}>
          <button
            onClick={navigateUp}
            disabled={currentPath === '/'}
            className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-50 transition-all"
            title="Go up"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <div className="flex-1 text-xs font-mono truncate text-muted-foreground">{currentPath}</div>
        </div>

        <div className="flex-1 overflow-auto p-2">
          {loading && items.length === 0 ? (
            <div className="text-center py-4 text-muted-foreground text-sm">Loading...</div>
          ) : error ? (
            <div className="text-center py-4 text-sm" style={{ color: 'var(--error)' }}>
              {error}
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-4 text-muted-foreground text-sm">Empty directory</div>
          ) : (
            <div className="space-y-1">
              {items.map((item, index) => (
                <button
                  key={index}
                  onClick={() => handleItemClick(item)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center gap-2 transition-all ${
                    selectedFile === item.path ? '' : 'hover:bg-white/5'
                  }`}
                  style={{
                    background: selectedFile === item.path ? 'rgba(99, 102, 241, 0.1)' : undefined,
                    borderLeft: selectedFile === item.path ? '2px solid var(--primary)' : '2px solid transparent',
                  }}
                >
                  {item.type === 'directory' ? (
                    <span style={{ color: 'var(--accent)' }}>📁</span>
                  ) : (
                    <span style={{ color: 'var(--muted-foreground)' }}>📄</span>
                  )}
                  <span className="flex-1 truncate">{item.name}</span>
                  {item.type === 'file' && item.size !== undefined && (
                    <span className="text-xs text-muted-foreground">
                      {item.size < 1024 ? `${item.size}B` : item.size < 1048576 ? `${(item.size / 1024).toFixed(1)}KB` : `${(item.size / 1048576).toFixed(1)}MB`}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Code Viewer */}
      <div className="flex-1 flex flex-col">
        {selectedFile ? (
          <>
            <div className="p-3 flex items-center justify-between" style={{ borderBottom: '1px solid var(--border)', background: 'var(--secondary)' }}>
              <div className="flex items-center gap-2">
                <span className="text-sm font-mono flex items-center gap-1">
                  📄 {selectedFile.split('/').pop()}
                  {hasUnsavedChanges() && <span style={{ color: 'var(--warning)' }}>●</span>}
                </span>
                <span className="text-xs px-2 py-0.5 rounded-lg" style={{ background: 'var(--muted)', color: 'var(--muted-foreground)' }}>
                  {getFileLanguage(selectedFile)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {!isEditing ? (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="px-3 py-1.5 text-sm rounded-lg hover:bg-white/10 flex items-center gap-1 transition-all"
                  >
                    ✏️ Edit
                  </button>
                ) : (
                  <>
                    <button
                      onClick={saveFile}
                      disabled={isSaving}
                      className="px-3 py-1.5 text-sm rounded-lg flex items-center gap-1 disabled:opacity-50 transition-all"
                      style={{ background: 'var(--success)', color: 'white' }}
                    >
                      💾 {isSaving ? 'Saving...' : 'Save'}
                    </button>
                    <button onClick={cancelEdit} className="px-3 py-1.5 text-sm rounded-lg hover:bg-white/10 transition-all">
                      Cancel
                    </button>
                  </>
                )}
                <button
                  onClick={() => {
                    if (hasUnsavedChanges() && !window.confirm('Discard unsaved changes?')) return;
                    setSelectedFile(null);
                    setFileContent('');
                    setEditedContent('');
                    setIsEditing(false);
                  }}
                  className="p-1.5 rounded-lg hover:bg-white/10 transition-all"
                  title="Close"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto relative">
              {loading ? (
                <div className="p-4 text-center text-muted-foreground">Loading file...</div>
              ) : isEditing ? (
                <textarea
                  value={editedContent}
                  onChange={(e) => setEditedContent(e.target.value)}
                  className="w-full h-full p-4 text-sm font-mono resize-none outline-none"
                  style={{ background: '#0d0d12', color: 'var(--foreground)', border: 'none' }}
                  spellCheck={false}
                />
              ) : (
                <pre className="p-4 text-sm font-mono whitespace-pre-wrap" style={{ background: '#0d0d12', color: 'var(--foreground)' }}>
                  <code>{fileContent || 'Empty file'}</code>
                </pre>
              )}
              {successMessage && (
                <div className="absolute top-0 left-0 right-0 p-3 text-sm flex items-center justify-center" style={{ background: 'var(--success)', color: 'white' }}>
                  ✓ {successMessage}
                </div>
              )}
              {error && (
                <div className="absolute bottom-0 left-0 right-0 p-2 text-sm" style={{ background: 'var(--error)', color: 'white' }}>
                  {error}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground">
            <div className="text-center">
              <div className="text-5xl mb-4">📂</div>
              <p className="text-lg">Select a file to view</p>
              <p className="text-sm mt-2 opacity-70">Navigate through directories and click on files</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

