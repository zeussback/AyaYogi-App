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
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
        isConnected
          ? 'border-[#b9dfc9] bg-[#e7f6ee] text-[#12613a]'
          : 'border-[#ecd7a4] bg-[#fcf6e5] text-[#7a5409]'
      }`}
    >
      {isConnected ? (
        <Wifi className="h-3.5 w-3.5" />
      ) : (
        <WifiOff className="h-3.5 w-3.5" />
      )}
      <span>{label}</span>
    </span>
  );
}
