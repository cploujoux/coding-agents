'use client';

import { QRCodeSVG } from 'qrcode.react';
import { useEffect } from 'react';

interface QRCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  previewUrl: string;
  sessionToken: string;
}

export function QRCodeModal({ isOpen, onClose, previewUrl, sessionToken }: QRCodeModalProps) {
  // Build the URL with bl_token
  const urlWithToken = `${previewUrl}${previewUrl.includes('?') ? '&' : '?'}bl_token=${sessionToken}`;

  // Build the Expo URL by replacing https:// with exp://
  const expoUrl = urlWithToken.replace('https://', 'exp://');

  // Close on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(0, 0, 0, 0.8)' }}
      onClick={onClose}
    >
      <div
        className="relative p-8 rounded-2xl max-w-md w-full mx-4"
        style={{ background: 'var(--secondary)', border: '1px solid var(--border)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-2xl hover:opacity-70 transition-opacity"
          style={{ color: 'var(--muted-foreground)' }}
        >
          ×
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="text-4xl mb-2">📱</div>
          <h2 className="text-xl font-bold gradient-text">Scan with Expo Go</h2>
          <p className="text-sm text-muted-foreground mt-2">
            Open Expo Go on your device and scan this QR code
          </p>
        </div>

        {/* QR Code */}
        <div className="flex justify-center mb-6">
          <div className="p-4 rounded-xl" style={{ background: 'white' }}>
            <QRCodeSVG
              value={expoUrl}
              size={200}
              level="M"
              includeMargin={false}
            />
          </div>
        </div>

        {/* URL display */}
        <div className="p-3 rounded-xl" style={{ background: 'var(--muted)', border: '1px solid var(--border)' }}>
          <div className="text-xs text-muted-foreground mb-1">Expo URL</div>
          <p className="text-xs font-mono break-all" style={{ color: 'var(--foreground)' }}>
            {expoUrl}
          </p>
        </div>

        {/* Instructions */}
        <div className="mt-4 text-center">
          <p className="text-xs text-muted-foreground">
            Scan with your camera or Expo Go app to open in the development client
          </p>
        </div>
      </div>
    </div>
  );
}
