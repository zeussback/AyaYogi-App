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
    <div className="mx-auto max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center">
      <h2 className="text-lg font-bold text-[var(--text-ink)]">
        AyaYogi Beach Giriş QR Kodu
      </h2>
      <p className="mt-1 text-sm text-[var(--text-muted)]">
        Müşteriler mekana girerken bu QR kodu okutarak müsait masaları görüp
        seçebilir ve sipariş verebilir.
      </p>

      <div className="my-6 inline-flex rounded-2xl border border-[var(--border-subtle)] bg-white p-5">
        <QRCodeSVG
          value={entryUrl}
          size={220}
          level="M"
          bgColor="#ffffff"
          fgColor="#16242b"
        />
      </div>

      <p className="mb-4 break-all rounded-xl bg-[var(--bg-sand)] px-3 py-2 font-mono text-xs text-[var(--text-ink)]">
        {entryUrl}
      </p>

      <div className="no-print flex gap-2.5">
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--text-ink)] hover:bg-[var(--bg-sand)]"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-[#12613a]" />
              Kopyalandı
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              Linki Kopyala
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-aegean)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-aegean-dark)]"
        >
          <Printer className="h-4 w-4" />
          Yazdır
        </button>
      </div>
    </div>
  );
}
