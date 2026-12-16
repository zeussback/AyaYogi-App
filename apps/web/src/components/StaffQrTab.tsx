import { Check, Copy, Printer } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useState } from 'react';

export function StaffQrTab() {
  const [copied, setCopied] = useState(false);
  const entryUrl = `${window.location.origin}/`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(entryUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures on non-HTTPS origins
    }
  };

  return (
    <div className="mx-auto max-w-md rounded-[10px] border border-[var(--kds-border)] bg-[var(--kds-surface)] p-5 text-center">
      <h2 className="text-base font-bold text-[var(--kds-text)]">
        Mekan Giriş QR Kodu
      </h2>

      <div className="my-5 inline-flex rounded-[10px] border border-[var(--kds-border-strong)] bg-white p-4">
        <QRCodeSVG
          value={entryUrl}
          size={220}
          level="M"
          bgColor="#ffffff"
          fgColor="#0d1115"
        />
      </div>

      <p className="mb-4 break-all rounded-[8px] border border-[var(--kds-border)] bg-[var(--kds-surface-muted)] px-3 py-2 font-mono text-xs text-[var(--kds-text-muted)]">
        {entryUrl}
      </p>

      <div className="no-print flex gap-2">
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-[8px] border border-[var(--kds-border-strong)] bg-[var(--kds-surface-muted)] px-3 text-sm font-semibold text-[var(--kds-text)] transition-colors hover:bg-[var(--kds-surface-hover)]"
        >
          {copied ? (
            <>
              <Check
                className="h-4 w-4 text-[var(--kds-live-text)]"
                aria-hidden="true"
              />
              <span>Kopyalandı</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" aria-hidden="true" />
              <span>Linki Kopyala</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-[8px] bg-[var(--kds-action-prep)] px-3 text-sm font-semibold text-white transition-colors hover:bg-[var(--kds-action-prep-hover)]"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          <span>Yazdır</span>
        </button>
      </div>
    </div>
  );
}
