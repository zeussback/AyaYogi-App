import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  tone: 'info' | 'success' | 'error';
  text: string;
}

interface ToastBannerProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function ToastBanner({ toast, onDismiss }: ToastBannerProps) {
  if (!toast) {
    return null;
  }

  const toneStyles = {
    info: 'border-[var(--color-aegean-border)] bg-[var(--color-aegean-mist)] text-[var(--color-aegean-abyss)]',
    success:
      'border-[var(--color-olive-bay-border)] bg-[var(--color-olive-bay-bg)] text-[var(--color-olive-bay-fg)]',
    error:
      'border-[var(--color-terracotta-border)] bg-[var(--color-terracotta-blush)] text-[var(--color-terracotta-ink)]',
  }[toast.tone];

  const Icon = {
    info: Info,
    success: CheckCircle2,
    error: AlertCircle,
  }[toast.tone];

  return (
    <div
      role="status"
      aria-live="polite"
      className={`mb-4 flex items-center justify-between gap-2 rounded-[12px] border px-3.5 py-2.5 text-sm font-medium ${toneStyles}`}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{toast.text}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Bildirimi kapat"
        className="-mr-2 -my-1.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] opacity-80 transition-opacity hover:opacity-100"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
