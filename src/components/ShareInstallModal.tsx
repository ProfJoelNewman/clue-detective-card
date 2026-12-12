import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  QrCode,
  Share2,
  Smartphone,
  X,
} from 'lucide-react';
import QRCode from 'qrcode';

export const LIVE_APP_URL = 'https://profjoelnewman.github.io/clue-detective-card/';

interface ShareInstallModalProps {
  canNativeInstall: boolean;
  isInstalled: boolean;
  onPromptInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
  onClose: () => void;
}

/**
 * Generates a clean, self-contained branded QR Invite PNG card via Canvas
 * so the user can text, AirDrop, email, or print it for family members.
 */
async function buildBrandedQrCardBlob(qrDataUrl: string, targetUrl: string): Promise<Blob | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 900;
      canvas.height = 1120;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }

      // Warm Tudor Slate background
      const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      grad.addColorStop(0, '#2A3245');
      grad.addColorStop(1, '#1E2433');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Gold outer border
      ctx.strokeStyle = '#EAC14D';
      ctx.lineWidth = 6;
      ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);

      // Header text
      ctx.fillStyle = '#EAC14D';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TUDOR MANSION CASE FILE', canvas.width / 2, 118);

      ctx.fillStyle = '#FCFBF7';
      ctx.font = 'bold 54px Georgia, serif';
      ctx.fillText('Clue Detective Card', canvas.width / 2, 185);

      ctx.fillStyle = '#CBD3E3';
      ctx.font = '26px sans-serif';
      ctx.fillText('Scan with your phone camera to play', canvas.width / 2, 236);

      // White QR card pad
      const qrBoxSize = 620;
      const qrBoxX = (canvas.width - qrBoxSize) / 2;
      const qrBoxY = 285;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 32);
      ctx.fill();

      ctx.drawImage(img, qrBoxX + 30, qrBoxY + 30, qrBoxSize - 60, qrBoxSize - 60);

      // Footer URL & PWA hint
      ctx.fillStyle = '#EAC14D';
      ctx.font = 'bold 24px monospace';
      ctx.fillText(targetUrl.replace(/^https?:\/\//, ''), canvas.width / 2, 975);

      ctx.fillStyle = '#CBD3E3';
      ctx.font = '22px sans-serif';
      ctx.fillText(
        'Tip: Use "Add to Home Screen" to install as a full-screen app',
        canvas.width / 2,
        1025,
      );

      canvas.toBlob((blob) => resolve(blob), 'image/png');
    };
    img.onerror = () => resolve(null);
    img.src = qrDataUrl;
  });
}

export const ShareInstallModal: React.FC<ShareInstallModalProps> = ({
  canNativeInstall,
  isInstalled,
  onPromptInstall,
  onClose,
}) => {
  const shareUrl =
    typeof window !== 'undefined' && window.location.hostname.endsWith('github.io')
      ? `${window.location.origin}${import.meta.env.BASE_URL}`
      : LIVE_APP_URL;

  const fallbackQrAsset = `${import.meta.env.BASE_URL}icons/clue-detective-qr.png`;
  const [qrDataUrl, setQrDataUrl] = useState<string>(fallbackQrAsset);
  const [copied, setCopied] = useState(false);
  const [installFeedback, setInstallFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(shareUrl, {
      width: 640,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#181E2C',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        // Fallback static PNG already set
      });
    return () => {
      active = false;
    };
  }, [shareUrl]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDownloadQr = async () => {
    const blob = await buildBrandedQrCardBlob(qrDataUrl, shareUrl);
    const href = blob ? URL.createObjectURL(blob) : qrDataUrl;
    const a = document.createElement('a');
    a.href = href;
    a.download = 'clue-detective-card-qr.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (blob) {
      window.setTimeout(() => URL.revokeObjectURL(href), 3000);
    }
  };

  const handleNativeShare = async () => {
    try {
      if (typeof navigator.share === 'function') {
        const blob = await buildBrandedQrCardBlob(qrDataUrl, shareUrl);
        if (blob && typeof navigator.canShare === 'function') {
          const file = new File([blob], 'clue-detective-card-qr.png', {
            type: 'image/png',
          });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: 'Clue Detective Card',
              text: 'Open your digital Clue Detective Card:',
              url: shareUrl,
              files: [file],
            });
            return;
          }
        }
        await navigator.share({
          title: 'Clue Detective Card',
          text: 'Open your digital Clue Detective Card for our game:',
          url: shareUrl,
        });
        return;
      }
      await handleCopyLink();
    } catch {
      // User cancelled share sheet
    }
  };

  const handleInstallClick = async () => {
    const outcome = await onPromptInstall();
    if (outcome === 'accepted') {
      setInstallFeedback('Installed! Launch Clue Card anytime from your Home Screen.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[92dvh] overflow-y-auto noir-scroll bg-[#2C3447] border-t sm:border border-[#EAC14D]/55 rounded-t-3xl sm:rounded-3xl p-4 sm:p-5 space-y-4 safe-pb shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-grid font-bold uppercase tracking-wider text-[#EAC14D]">
              <QrCode className="w-3.5 h-3.5" />
              Share &amp; Install PWA
            </div>
            <h2 className="font-serif-editorial text-xl font-bold text-[#FCFBF7]">
              Invite Players &amp; Install App
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share and install modal"
            className="w-11 h-11 rounded-xl bg-[#222836] border border-[#44506B] flex items-center justify-center text-[#CBD3E3] hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scannable QR Code Card */}
        <div className="rounded-2xl bg-[#222836] border border-[#44506B] p-4 flex flex-col items-center text-center space-y-3">
          <div className="p-3 rounded-2xl bg-white shadow-lg border-2 border-[#EAC14D]">
            <img
              src={qrDataUrl}
              alt="QR code for Clue Detective Card"
              className="w-52 h-52 sm:w-56 sm:h-56 object-contain block"
            />
          </div>
          <div className="space-y-1">
            <p className="text-xs sm:text-sm font-semibold text-[#FCFBF7]">
              Point any phone camera here to open Clue Detective Card
            </p>
            <p className="font-mono-grid text-[11px] text-[#EAC14D] break-all">
              {shareUrl}
            </p>
          </div>

          {/* Share / Download QR / Copy Link Buttons */}
          <div className="w-full grid grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              onClick={handleNativeShare}
              className="min-h-[46px] px-2 rounded-xl bg-[#EAC14D] text-[#171C26] font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition"
            >
              <Share2 className="w-4 h-4 shrink-0" />
              Share
            </button>

            <button
              type="button"
              onClick={handleDownloadQr}
              className="min-h-[46px] px-2 rounded-xl bg-[#2C3447] border border-[#EAC14D]/55 text-[#FCFBF7] font-semibold text-xs flex items-center justify-center gap-1.5 hover:bg-[#343E54] active:scale-95 transition"
            >
              <Download className="w-4 h-4 text-[#EAC14D] shrink-0" />
              Save QR
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              className="min-h-[46px] px-2 rounded-xl bg-[#2C3447] border border-[#44506B] text-[#FCFBF7] font-semibold text-xs flex items-center justify-center gap-1.5 hover:bg-[#343E54] active:scale-95 transition"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-[#34D399] shrink-0" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-[#CBD3E3] shrink-0" />
                  Copy URL
                </>
              )}
            </button>
          </div>
        </div>

        {/* Native 1-Tap PWA Install OR Home Screen Guide */}
        <div className="rounded-2xl bg-[#222836] border border-[#44506B] p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-[#EAC14D] shrink-0" />
              <span className="text-sm font-bold text-[#FCFBF7]">
                Install as Full-Screen Phone App (PWA)
              </span>
            </div>
            {isInstalled && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#10B981]/25 text-[#6EE7B7] font-mono-grid text-[10px] font-bold">
                <CheckCircle2 className="w-3 h-3" /> INSTALLED
              </span>
            )}
          </div>

          {canNativeInstall && !isInstalled && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="w-full min-h-[50px] rounded-xl bg-gradient-to-r from-[#D4A734] via-[#EAC14D] to-[#F5D36C] text-[#171C26] font-extrabold text-sm flex items-center justify-center gap-2 shadow-[0_4px_16px_rgba(234,193,77,0.3)] active:scale-98 transition"
            >
              <Download className="w-4 h-4" />
              Install Clue Detective Card Now
            </button>
          )}

          {installFeedback && (
            <div className="text-xs font-semibold text-[#6EE7B7] bg-[#10B981]/15 border border-[#10B981]/40 rounded-xl px-3 py-2">
              {installFeedback}
            </div>
          )}

          {!isInstalled && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#CBD3E3]">
              <div className="rounded-xl bg-[#2C3447] border border-[#44506B] p-2.5 space-y-0.5">
                <div className="font-bold text-[#FCFBF7]">iPhone / iPad (Safari)</div>
                <div>
                  Tap <strong>Share</strong> (square with arrow) →{' '}
                  <strong>Add to Home Screen</strong>.
                </div>
              </div>
              <div className="rounded-xl bg-[#2C3447] border border-[#44506B] p-2.5 space-y-0.5">
                <div className="font-bold text-[#FCFBF7]">Android (Chrome)</div>
                <div>
                  Tap <strong>Install App</strong> above, or tap <strong>⋮</strong> →{' '}
                  <strong>Install app</strong>.
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
