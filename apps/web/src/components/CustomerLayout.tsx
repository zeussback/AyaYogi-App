import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Info,
  LogOut,
  MapPin,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { ConnectionState } from '../api/wsClient';
import { HERO_COVER_IMAGE } from '../config/menuMedia';

export interface CustomerActiveTable {
  name: string;
  zoneLabel: string;
  joinCode?: string;
  onClickTable?: () => void;
  onCopyCode?: () => void;
  copiedCode?: boolean;
}

interface CustomerLayoutProps {
  activeTable?: CustomerActiveTable | null;
  wsState?: ConnectionState;
  onBack?: () => void;
  backLabel?: string;
  onLeaveTable?: () => void;
  showStaffLink?: boolean;
  subHeader?: ReactNode;
  bottomPaddingClass?: string;
  children: ReactNode;
}

function AyaYogiEmblem() {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="h-9 w-9 shrink-0 rounded-[11px] ring-1 ring-white/30"
    >
      <rect width="64" height="64" rx="14" fill="#0e5a6b" />
      <circle cx="32" cy="24" r="9" fill="#f7f3eb" />
      <path
        d="M12 41c5-4 10-4 15 0s10 4 15 0 10-4 10 0"
        stroke="#f7f3eb"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M16 50c4-3 8-3 12 0s8 3 12 0 8-3 8 0"
        stroke="#c75b39"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CustomerLayout({
  activeTable,
  wsState = 'connected',
  onBack,
  backLabel = 'Masalar listesine dön',
  onLeaveTable,
  showStaffLink = false,
  subHeader,
  bottomPaddingClass = 'pb-10',
  children,
}: CustomerLayoutProps) {
  const [infoOpen, setInfoOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const infoBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!infoOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setInfoOpen(false);
        infoBtnRef.current?.focus();
      }
    };

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        popoverRef.current?.contains(target) ||
        infoBtnRef.current?.contains(target)
      ) {
        return;
      }
      setInfoOpen(false);
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [infoOpen]);

  const isLive = wsState === 'connected';
  const connectionLabel =
    wsState === 'connected'
      ? 'Canlı bağlantı aktif'
      : wsState === 'connecting'
        ? 'Bağlanıyor...'
        : 'Yeniden bağlanıyor...';

  return (
    <div className="min-h-screen w-full bg-[#e6dccb] sm:px-4 sm:py-6">
      <div className="relative mx-auto flex min-h-screen w-full max-w-md flex-col bg-[var(--color-sunlit-sand)] sm:min-h-[calc(100vh-3rem)] sm:overflow-x-clip sm:rounded-[28px] sm:border sm:border-[#d5c8b2] sm:shadow-[0_24px_60px_-16px_rgba(22,36,43,0.22)]">
        <header className="relative h-[216px] w-full shrink-0 sm:rounded-t-[27px]">
          <div className="absolute inset-0 overflow-hidden sm:rounded-t-[27px]">
            <img
              src={HERO_COVER_IMAGE}
              alt=""
              aria-hidden="true"
              className="h-full w-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#0c1d24]/95 via-[#0c1d24]/55 to-[#0c1d24]/22"
            />
          </div>

          <div className="relative z-30 flex h-full flex-col justify-between px-5 pt-4 pb-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {onBack ? (
                  <button
                    type="button"
                    onClick={onBack}
                    aria-label={backLabel}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-[#0c1d24]/55 text-white backdrop-blur-md transition-colors hover:bg-[#0c1d24]/80"
                  >
                    <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                ) : (
                  <AyaYogiEmblem />
                )}
              </div>

              <div className="flex items-center gap-2">
                {showStaffLink ? (
                  <Link
                    to="/admin"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/25 bg-[#0c1d24]/55 px-3 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-[#0c1d24]/80"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-[#f4c98e]" aria-hidden="true" />
                    <span>Personel</span>
                  </Link>
                ) : null}

                <button
                  ref={infoBtnRef}
                  type="button"
                  onClick={() => setInfoOpen((v) => !v)}
                  aria-label="Masa kodu ve bağlantı bilgileri"
                  aria-expanded={infoOpen}
                  aria-haspopup="dialog"
                  className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-[#0c1d24]/55 text-white backdrop-blur-md transition-colors hover:bg-[#0c1d24]/80"
                >
                  <Info className="h-4.5 w-4.5" aria-hidden="true" />
                  <span
                    aria-hidden="true"
                    className={`absolute top-1.5 right-1.5 h-2 w-2 rounded-full ring-2 ring-[#0c1d24]/75 ${
                      isLive ? 'bg-[#4ade80]' : 'bg-[#fbbf24]'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div>
              <h1 className="font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-white drop-shadow-[0_2px_10px_rgba(12,29,36,0.55)]">
                AyaYogi Beach{' '}
                <span className="text-[#f4c98e]" aria-hidden="true">
                  •
                </span>{' '}
                <span className="text-[20px] font-normal text-white/92">
                  Çeşme
                </span>
              </h1>

              {activeTable ? (
                activeTable.onClickTable ? (
                  <button
                    type="button"
                    onClick={activeTable.onClickTable}
                    className="mt-2.5 inline-flex items-center gap-2 rounded-full border border-white/30 bg-[#0c1d24]/45 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-[#0c1d24]/65"
                  >
                    <MapPin
                      className="h-3.5 w-3.5 shrink-0 text-[#f4c98e]"
                      aria-hidden="true"
                    />
                    <span>{activeTable.name}</span>
                    <span className="text-white/60" aria-hidden="true">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#f4c98e]">
                      <span>Masama Dön</span>
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </span>
                  </button>
                ) : (
                  <div className="mt-2.5 inline-flex items-center gap-2 rounded-full border border-white/30 bg-[#0c1d24]/45 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
                    <MapPin
                      className="h-3.5 w-3.5 shrink-0 text-[#f4c98e]"
                      aria-hidden="true"
                    />
                    <span>{activeTable.name}</span>
                    <span className="text-white/60" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-medium text-white/90">
                      {activeTable.zoneLabel}
                    </span>
                  </div>
                )
              ) : (
                <p className="mt-1.5 text-[13px] font-medium text-white/85">
                  Ege kıyısında şezlong ve masa servisi
                </p>
              )}
            </div>
          </div>

          {infoOpen ? (
            <div
              ref={popoverRef}
              role="dialog"
              aria-label="Masa ve bağlantı bilgileri"
              className="absolute top-15 right-5 z-40 w-68 rounded-[16px] border border-[var(--color-sandstone-border)] bg-[var(--color-limewash-white)] p-3.5 text-[var(--color-maritime-ink)] shadow-[var(--shadow-sheet)]"
            >
              <div className="flex items-center justify-between gap-2 pb-2.5">
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isLive
                        ? 'bg-[var(--color-olive-bay-fg)]'
                        : 'bg-[var(--color-sun-ochre-fg)]'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="text-[13px] font-semibold text-[var(--color-maritime-ink)]">
                    {connectionLabel}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setInfoOpen(false)}
                  aria-label="Bilgi penceresini kapat"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--color-coastal-slate)] hover:bg-[var(--color-stone-linen)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {activeTable?.joinCode ? (
                <div className="border-t border-[var(--color-sandstone-border)] pt-2.5">
                  <p className="text-[12px] font-medium text-[var(--color-coastal-slate)]">
                    Masa Katılım Kodu (Arkadaşlarınla paylaş)
                  </p>
                  <div className="mt-1.5 flex items-center justify-between gap-2 rounded-[12px] border border-[var(--color-aegean-border)] bg-[var(--color-aegean-mist)] px-3 py-2">
                    <strong className="text-base font-bold tracking-[0.22em] text-[var(--color-aegean-deep)] tabular-nums">
                      {activeTable.joinCode}
                    </strong>
                    {activeTable.onCopyCode ? (
                      <button
                        type="button"
                        onClick={activeTable.onCopyCode}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-[8px] border border-[var(--color-aegean-border)] bg-[var(--color-limewash-white)] px-2.5 text-[12px] font-semibold text-[var(--color-maritime-ink)] transition-colors hover:bg-[var(--color-sunlit-sand)]"
                      >
                        {activeTable.copiedCode ? (
                          <>
                            <Check
                              className="h-3.5 w-3.5 text-[var(--color-olive-bay-fg)]"
                              aria-hidden="true"
                            />
                            <span>Kopyalandı</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Kopyala</span>
                          </>
                        )}
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {onLeaveTable ? (
                <div className="mt-2.5 border-t border-[var(--color-sandstone-border)] pt-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setInfoOpen(false);
                      onLeaveTable();
                    }}
                    className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-[10px] border border-[var(--color-terracotta-border)] bg-[var(--color-terracotta-blush)] px-3 text-[13px] font-semibold text-[var(--color-terracotta-ink)] transition-colors hover:bg-[#fae2db]"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Masadan Ayrıl</span>
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
        </header>

        {subHeader ? (
          <div className="border-b border-[var(--color-sandstone-border)] bg-[var(--color-limewash-white)] px-5">
            {subHeader}
          </div>
        ) : null}

        <main className={`flex-1 px-5 pt-4 ${bottomPaddingClass}`}>
          {children}
        </main>
      </div>
    </div>
  );
}
