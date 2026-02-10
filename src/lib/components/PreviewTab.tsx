'use client';

import { RefObject } from 'react';

interface PreviewTabProps {
  previewUrl: string | null;
  isPreviewLoading: boolean;
  iframeRef: RefObject<HTMLIFrameElement | null>;
  onRefresh: () => void;
}

export function PreviewTab({ previewUrl, isPreviewLoading, iframeRef, onRefresh }: PreviewTabProps) {
  return (
    <div className="h-full relative" style={{ background: 'var(--background)' }}>
      {previewUrl ? (
        <div className="absolute inset-0 p-4">
          <div
            className="relative h-full w-full rounded-xl overflow-hidden"
            style={{ border: '2px solid var(--border)', boxShadow: 'var(--glow-primary)' }}
          >
            {/* Browser Chrome */}
            <div className="h-10 flex items-center px-4 gap-3" style={{ background: 'var(--secondary)' }}>
              <div className="flex gap-2">
                <div className="h-3 w-3 rounded-full" style={{ background: 'var(--error)' }} />
                <div className="h-3 w-3 rounded-full" style={{ background: 'var(--warning)' }} />
                <div className="h-3 w-3 rounded-full" style={{ background: 'var(--success)' }} />
              </div>
              <div
                className="flex-1 text-xs font-mono truncate px-3 py-1 rounded-lg"
                style={{ background: 'var(--muted)', color: 'var(--muted-foreground)' }}
              >
                {previewUrl}
              </div>
              <button
                onClick={onRefresh}
                className="p-1.5 rounded-lg transition-all hover:scale-110"
                style={{ color: 'var(--muted-foreground)' }}
                title="Refresh preview"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
              </button>
            </div>

            {/* Loading Overlay */}
            {isPreviewLoading ? (
              <div
                className="absolute inset-0 z-10 flex flex-col items-center justify-center"
                style={{ background: 'var(--background)', top: '40px' }}
              >
                <div
                  className="h-12 w-12 rounded-full border-4 animate-spin mb-4"
                  style={{
                    borderColor: 'var(--border)',
                    borderTopColor: 'var(--primary)',
                    borderRightColor: 'transparent',
                    borderBottomColor: 'var(--accent)',
                    borderLeftColor: 'transparent',
                  }}
                />
                <p className="text-sm text-muted-foreground">Starting dev server...</p>
              </div>
            ) : (
              <iframe ref={iframeRef} src={previewUrl} className="w-full h-[calc(100%-40px)]" title="App Preview" />
            )}
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-center h-full text-muted-foreground">
          <div className="text-center">
            <div className="text-5xl mb-4">🔌</div>
            <p>Preview not available yet</p>
          </div>
        </div>
      )}
    </div>
  );
}

