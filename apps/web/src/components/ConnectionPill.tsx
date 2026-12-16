import { Wifi, WifiOff } from 'lucide-react';
import type { ConnectionState } from '../api/wsClient';

export function ConnectionPill({ state }: { state: ConnectionState }) {
  const isConnected = state === 'connected';
  const label =
    state === 'connected'
      ? 'Canlı'
      : state === 'connecting'
        ? 'Bağlanıyor...'
        : 'Yeniden bağlanıyor...';

  return (
    <span
      aria-live="polite"
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold ${
        isConnected
          ? 'border-[var(--color-olive-bay-border)] bg-[var(--color-olive-bay-bg)] text-[var(--color-olive-bay-fg)]'
          : 'border-[var(--color-sun-ochre-border)] bg-[var(--color-sun-ochre-bg)] text-[var(--color-sun-ochre-fg)]'
      }`}
    >
      {isConnected ? (
        <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
      ) : (
        <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      <span>{label}</span>
    </span>
  );
}
