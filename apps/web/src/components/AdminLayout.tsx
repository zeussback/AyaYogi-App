import { LogOut, Volume2, VolumeX, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { STAFF_ROLE_LABELS, type StaffUserDto } from '@ayayogi/shared';
import type { ConnectionState } from '../api/wsClient';
import type { ToastMessage } from './ToastBanner';

export type AdminView = 'kds' | 'menu' | 'qr';

interface AdminLayoutProps {
  user: StaffUserDto;
  wsState: ConnectionState;
  occupiedTablesCount: number;
  totalTablesCount: number;
  pendingOrdersCount: number;
  activeView: AdminView;
  isAdmin: boolean;
  onChangeView: (view: AdminView) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onLogout: () => void;
  toast: ToastMessage | null;
  onDismissToast: () => void;
  lockViewportHeight?: boolean;
  children: ReactNode;
}

const VIEW_OPTIONS: Array<{ key: AdminView; label: string }> = [
  { key: 'kds', label: 'Operasyon' },
  { key: 'menu', label: 'Menü Stok' },
  { key: 'qr', label: 'QR' },
];

export function AdminLayout({
  user,
  wsState,
  occupiedTablesCount,
  totalTablesCount,
  pendingOrdersCount,
  activeView,
  isAdmin,
  onChangeView,
  soundEnabled,
  onToggleSound,
  onLogout,
  toast,
  onDismissToast,
  lockViewportHeight = false,
  children,
}: AdminLayoutProps) {
  const connectionMeta =
    wsState === 'connected'
      ? {
          label: 'Canlı',
          dotClass: 'bg-[var(--kds-live-text)]',
          textClass: 'text-[var(--kds-live-text)]',
        }
      : wsState === 'connecting'
        ? {
            label: 'Bağlanıyor',
            dotClass: 'bg-[var(--kds-amber-text)]',
            textClass: 'text-[var(--kds-amber-text)]',
          }
        : {
            label: 'Bağlantı Koptu',
            dotClass: 'bg-[var(--kds-new-text)]',
            textClass: 'text-[var(--kds-new-text)]',
          };

  const toastStyles = toast
    ? {
        info: 'border-[var(--kds-border-strong)] bg-[var(--kds-surface-hover)] text-[var(--kds-text)]',
        success:
          'border-[var(--kds-live-border)] bg-[var(--kds-live-bg)] text-[var(--kds-live-text)]',
        error:
          'border-[var(--kds-new-border)] bg-[var(--kds-new-bg)] text-[var(--kds-new-text)]',
      }[toast.tone]
    : '';

  return (
    <div
      className={`kds-shell flex w-full flex-col overflow-x-hidden bg-[var(--kds-canvas)] text-[var(--kds-text)] ${
        lockViewportHeight
          ? 'min-h-screen lg:h-screen lg:overflow-hidden'
          : 'min-h-screen'
      }`}
    >
      <header className="no-print sticky top-0 z-20 w-full shrink-0 border-b border-[var(--kds-border)] bg-[var(--kds-bar)] px-3 sm:px-4">
        <div className="flex min-h-[48px] flex-wrap items-center justify-between gap-x-4 gap-y-2 py-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-sm font-bold tracking-[-0.01em] text-[var(--kds-text)]">
              AyaYogi KDS
            </span>
            <span className="rounded-[6px] border border-[var(--kds-border)] bg-[var(--kds-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--kds-text-muted)]">
              {STAFF_ROLE_LABELS[user.role]}
            </span>

            {isAdmin ? (
              <nav
                aria-label="Yönetici görünüm seçimi"
                className="flex items-center gap-1 rounded-[8px] border border-[var(--kds-border)] bg-[var(--kds-surface-muted)] p-0.5"
              >
                {VIEW_OPTIONS.map((item) => {
                  const active = activeView === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => onChangeView(item.key)}
                      aria-current={active ? 'page' : undefined}
                      className={`min-h-[34px] rounded-[6px] px-2.5 text-xs font-semibold transition-colors duration-150 ${
                        active
                          ? 'bg-[var(--kds-surface-hover)] text-[var(--kds-text)]'
                          : 'text-[var(--kds-text-muted)] hover:text-[var(--kds-text)]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </nav>
            ) : null}
          </div>

          <div
            aria-label="Canlı operasyon durumu"
            className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums"
          >
            <span
              aria-live="polite"
              className={`inline-flex items-center gap-1.5 font-semibold ${connectionMeta.textClass}`}
            >
              <span
                className={`h-2 w-2 rounded-full ${connectionMeta.dotClass}`}
                aria-hidden="true"
              />
              <span>{connectionMeta.label}</span>
            </span>

            <span className="h-3.5 w-px bg-[var(--kds-border)]" aria-hidden="true" />

            <span className="inline-flex items-center gap-1.5 text-[var(--kds-text-muted)]">
              <span>Dolu Masa</span>
              <strong className="font-bold text-[var(--kds-text)]">
                {occupiedTablesCount}/{totalTablesCount}
              </strong>
            </span>

            <span className="h-3.5 w-px bg-[var(--kds-border)]" aria-hidden="true" />

            <span className="inline-flex items-center gap-1.5 text-[var(--kds-text-muted)]">
              <span>Bekleyen Sipariş</span>
              <strong
                className={`font-bold ${
                  pendingOrdersCount > 0
                    ? 'text-[var(--kds-new-text)]'
                    : 'text-[var(--kds-text)]'
                }`}
              >
                {pendingOrdersCount}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={
                soundEnabled
                  ? 'Sipariş bildirim sesini kapat'
                  : 'Sipariş bildirim sesini aç'
              }
              title={soundEnabled ? 'Ses açık' : 'Ses kapalı'}
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-[8px] border border-[var(--kds-border)] bg-[var(--kds-surface)] text-[var(--kds-text)] transition-colors duration-150 hover:bg-[var(--kds-surface-hover)]"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-[var(--kds-live-text)]" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4 text-[var(--kds-text-dim)]" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] border border-[var(--kds-border)] bg-[var(--kds-surface)] px-3 text-xs font-semibold text-[var(--kds-text)] transition-colors duration-150 hover:bg-[var(--kds-surface-hover)]"
            >
              <LogOut className="h-3.5 w-3.5 text-[var(--kds-text-muted)]" aria-hidden="true" />
              <span>Çıkış</span>
            </button>
          </div>
        </div>
      </header>

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className={`no-print flex w-full shrink-0 items-center justify-between gap-3 border-b px-4 py-2 text-xs font-semibold ${toastStyles}`}
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={onDismissToast}
            aria-label="Bildirimi kapat"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] opacity-80 transition-opacity hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <main className="flex min-h-0 w-full flex-1 flex-col">{children}</main>
    </div>
  );
}
