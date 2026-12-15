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
    info: 'border-[#bdd6dc] bg-[#edf6f8] text-[#0c4654]',
    success: 'border-[#b9dfc9] bg-[#e7f6ee] text-[#12613a]',
    error: 'border-[#ebc5ba] bg-[#fdf1ed] text-[#8c2f16]',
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
      className={`mb-4 flex items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-sm font-medium ${toneStyles}`}
    >
      <div className="flex items-start gap-2.5">
        <Icon className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{toast.text}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Bildirimi kapat"
        className="rounded p-0.5 opacity-80 hover:opacity-100"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
