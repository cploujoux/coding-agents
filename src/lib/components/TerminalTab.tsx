'use client';

interface TerminalTabProps {
  sessionUrl: string | null;
  sessionToken: string | null;
}

export function TerminalTab({ sessionUrl, sessionToken }: TerminalTabProps) {
  if (!sessionUrl || !sessionToken) {
    return (
      <div className="h-full flex items-center justify-center" style={{ background: '#0d0d12', color: 'var(--foreground)' }}>
        <p className="text-muted-foreground">Session not available</p>
      </div>
    );
  }

  const terminalUrl = `${sessionUrl}/terminal?bl_preview_token=${sessionToken}`;

  return (
    <div className="h-full flex flex-col" style={{ background: '#0d0d12' }}>
      <iframe
        src={terminalUrl}
        className="w-full h-full border-0"
        title="Terminal"
        allow="clipboard-read; clipboard-write"
      />
    </div>
  );
}

