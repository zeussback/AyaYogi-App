import {
  ArrowRight,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ERROR_CODES,
  TABLE_ZONE_LABELS,
  TABLE_ZONES,
  type CustomerSessionState,
  type TablePublic,
  type TableZone,
} from '@ayayogi/shared';
import {
  ApiClientError,
  claimTable,
  fetchCurrentSession,
  fetchTables,
  joinTable,
} from '../api/client';
import {
  clearTableSessionToken,
  getTableSessionToken,
  setTableSessionToken,
} from '../api/storage';
import { RealtimeClient, type ConnectionState } from '../api/wsClient';
import { ClaimTableSheet } from '../components/ClaimTableSheet';
import { ConnectionPill } from '../components/ConnectionPill';
import { JoinTableModal } from '../components/JoinTableModal';
import { TableStatusBadge } from '../components/StatusBadge';
import { ToastBanner, type ToastMessage } from '../components/ToastBanner';

type ZoneFilter = 'all' | TableZone;

function AyaYogiEmblem() {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="h-9 w-9 shrink-0 rounded-[10px]"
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

export function TableSelectionPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [tables, setTables] = useState<TablePublic[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [zoneFilter, setZoneFilter] = useState<ZoneFilter>('all');
  const [wsState, setWsState] = useState<ConnectionState>('connecting');

  const [activeSession, setActiveSession] = useState<CustomerSessionState | null>(
    null,
  );
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [claimTarget, setClaimTarget] = useState<TablePublic | null>(null);
  const [claimSubmitting, setClaimSubmitting] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);

  const [joinTarget, setJoinTarget] = useState<TablePublic | null>(null);
  const [joinSubmitting, setJoinSubmitting] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  const toastIdRef = useRef(1);
  const showToast = useCallback((tone: ToastMessage['tone'], text: string) => {
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, tone, text });
  }, []);

  const loadData = useCallback(async () => {
    setLoadError(null);
    try {
      const list = await fetchTables();
      setTables(list);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Masalar yüklenirken hata oluştu.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const navNotice = (location.state as { notice?: string } | null)?.notice;
    if (navNotice) {
      showToast('info', navNotice);
      window.history.replaceState({}, '');
    }
  }, [location.state, showToast]);

  useEffect(() => {
    void loadData();

    const savedToken = getTableSessionToken();
    if (savedToken) {
      fetchCurrentSession(savedToken)
        .then((session) => setActiveSession(session))
        .catch((err) => {
          if (
            err instanceof ApiClientError &&
            (err.code === ERROR_CODES.SESSION_CLOSED ||
              err.code === ERROR_CODES.SESSION_INVALID ||
              err.code === ERROR_CODES.SESSION_REQUIRED)
          ) {
            clearTableSessionToken();
            setActiveSession(null);
          }
        });
    }
  }, [loadData]);

  useEffect(() => {
    const client = new RealtimeClient({
      subscription: { type: 'subscribe:public' },
      onStateChange: setWsState,
      onReconnect: () => {
        void loadData();
      },
      onEvent: (event) => {
        if (event.type === 'tables:updated') {
          setTables(event.tables);
        }
      },
    });
    client.start();
    return () => client.stop();
  }, [loadData]);

  const handleConfirmClaim = async (table: TablePublic) => {
    setClaimSubmitting(true);
    setClaimError(null);
    try {
      const res = await claimTable(table.id);
      setTableSessionToken(res.sessionToken);
      navigate('/masa');
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Masa seçilirken bir hata oluştu.';
      setClaimError(msg);
      await loadData();
    } finally {
      setClaimSubmitting(false);
    }
  };

  const handleSubmitJoin = async (table: TablePublic, joinCode: string) => {
    setJoinSubmitting(true);
    setJoinError(null);
    try {
      const res = await joinTable(table.id, joinCode);
      setTableSessionToken(res.sessionToken);
      navigate('/masa');
    } catch (err) {
      setJoinError(
        err instanceof ApiClientError
          ? err.message
          : 'Masaya katılırken bir hata oluştu.',
      );
    } finally {
      setJoinSubmitting(false);
    }
  };

  const availableCount = tables.filter((t) => t.status === 'available').length;
  const filteredTables =
    zoneFilter === 'all' ? tables : tables.filter((t) => t.zone === zoneFilter);

  return (
    <div
      className={`min-h-screen overflow-x-hidden bg-[var(--color-sunlit-sand)] ${
        activeSession ? 'pb-28' : 'pb-10'
      }`}
    >
      <header className="sticky top-0 z-20 border-b border-[var(--color-sandstone-border)] bg-[var(--color-limewash-white)]/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <AyaYogiEmblem />
            <div className="min-w-0">
              <h1 className="font-display truncate text-[19px] font-semibold leading-none tracking-[-0.02em] text-[var(--color-maritime-ink)]">
                AyaYogi Beach
              </h1>
              <p className="mt-1 truncate text-[11px] font-medium text-[var(--color-coastal-slate)]">
                Çeşme
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <ConnectionPill state={wsState} />
            <Link
              to="/admin"
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-[var(--color-sandstone-border)] bg-[var(--color-sunlit-sand)] px-3 text-xs font-semibold text-[var(--color-maritime-ink)] transition-colors hover:bg-[var(--color-stone-linen)]"
            >
              <ShieldCheck
                className="h-3.5 w-3.5 text-[var(--color-aegean-deep)]"
                aria-hidden="true"
              />
              <span>Personel</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 pt-6">
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

        <section className="mb-5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <h2 className="font-display text-[26px] font-semibold leading-[1.15] tracking-[-0.02em] text-[var(--color-maritime-ink)] sm:text-[30px]">
              Müsait Masanızı Seçin
            </h2>
            {!loading ? (
              <span className="inline-flex shrink-0 items-center rounded-full border border-[var(--color-olive-bay-border)] bg-[var(--color-olive-bay-bg)] px-3 py-1 text-xs font-bold text-[var(--color-olive-bay-fg)] tabular-nums">
                {availableCount} / {tables.length} Müsait
              </span>
            ) : null}
          </div>
          <p className="mt-2 max-w-[46ch] text-sm leading-relaxed text-[var(--color-coastal-slate)]">
            Boş bir şezlong veya masaya dokunup oturabilir, dolu bir masaya 4
            haneli kodla katılabilirsiniz.
          </p>
        </section>

        <div
          role="tablist"
          aria-label="Mekan bölgeleri"
          className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={zoneFilter === 'all'}
            onClick={() => setZoneFilter('all')}
            className={`inline-flex min-h-[44px] shrink-0 items-center rounded-full border px-4 text-[13px] font-semibold transition-colors duration-150 ${
              zoneFilter === 'all'
                ? 'border-[var(--color-aegean-deep)] bg-[var(--color-aegean-deep)] text-[var(--color-limewash-white)]'
                : 'border-[var(--color-sandstone-border)] bg-[var(--color-limewash-white)] text-[var(--color-maritime-ink)] hover:bg-[var(--color-stone-linen)]'
            }`}
          >
            Tümü
          </button>
          {TABLE_ZONES.map((zone) => {
            const zoneAvail = tables.filter(
              (t) => t.zone === zone && t.status === 'available',
            ).length;
            const selected = zoneFilter === zone;
            return (
              <button
                key={zone}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setZoneFilter(zone)}
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border px-4 text-[13px] font-semibold transition-colors duration-150 ${
                  selected
                    ? 'border-[var(--color-aegean-deep)] bg-[var(--color-aegean-deep)] text-[var(--color-limewash-white)]'
                    : 'border-[var(--color-sandstone-border)] bg-[var(--color-limewash-white)] text-[var(--color-maritime-ink)] hover:bg-[var(--color-stone-linen)]'
                }`}
              >
                <span>{TABLE_ZONE_LABELS[zone]}</span>
                <span className="opacity-80 tabular-nums">({zoneAvail})</span>
              </button>
            );
          })}
        </div>

        {loading ? (
          <div
            role="status"
            aria-busy="true"
            aria-label="Masalar yükleniyor"
            className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4"
          >
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="min-h-[124px] animate-pulse rounded-[16px] border border-[var(--color-sandstone-border)] bg-[var(--color-stone-linen)]"
              />
            ))}
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="rounded-[16px] border border-[var(--color-terracotta-border)] bg-[var(--color-terracotta-blush)] p-6 text-center"
          >
            <p className="text-sm font-semibold text-[var(--color-terracotta-ink)]">
              {loadError}
            </p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                void loadData();
              }}
              className="mt-4 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[12px] bg-[var(--color-aegean-deep)] px-5 text-sm font-semibold text-[var(--color-limewash-white)] transition-colors hover:bg-[var(--color-aegean-abyss)]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Tekrar Dene</span>
            </button>
          </div>
        ) : filteredTables.length === 0 ? (
          <div
            role="status"
            className="rounded-[16px] border border-[var(--color-sandstone-border)] bg-[var(--color-limewash-white)] p-7 text-center"
          >
            <p className="text-sm font-medium text-[var(--color-coastal-slate)]">
              Bu bölgede gösterilecek masa bulunamadı.
            </p>
            {zoneFilter !== 'all' ? (
              <button
                type="button"
                onClick={() => setZoneFilter('all')}
                className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-[12px] border border-[var(--color-sandstone-border)] bg-[var(--color-sunlit-sand)] px-4 text-sm font-semibold text-[var(--color-maritime-ink)] transition-colors hover:bg-[var(--color-stone-linen)]"
              >
                Tüm Masaları Göster
              </button>
            ) : null}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {filteredTables.map((table) => {
              const isAvailable = table.status === 'available';
              return (
                <button
                  key={table.id}
                  type="button"
                  aria-label={`${table.name}, ${TABLE_ZONE_LABELS[table.zone]}, ${table.capacity} kişilik, ${isAvailable ? 'Müsait — oturmak için dokunun' : 'Dolu — kodla katılmak için dokunun'}`}
                  onClick={() => {
                    if (isAvailable) {
                      setClaimError(null);
                      setClaimTarget(table);
                    } else {
                      setJoinError(null);
                      setJoinTarget(table);
                    }
                  }}
                  className={`flex min-h-[124px] flex-col justify-between rounded-[16px] border p-3.5 text-left transition-[border-color,background-color,transform] duration-150 active:scale-[0.985] sm:p-4 ${
                    isAvailable
                      ? 'border-[var(--color-olive-bay-border)] bg-[var(--color-limewash-white)] hover:border-[var(--color-aegean-deep)]'
                      : 'border-[var(--color-sandstone-border)] bg-[var(--color-stone-linen)]/85 hover:border-[var(--color-warm-clay-border)]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[16px] font-bold leading-snug text-[var(--color-maritime-ink)]">
                        {table.name}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 pt-0.5 text-xs font-semibold text-[var(--color-coastal-slate)] tabular-nums">
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                        {table.capacity}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-[var(--color-coastal-slate)]">
                      {TABLE_ZONE_LABELS[table.zone]}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2">
                    <TableStatusBadge status={table.status} />
                    {isAvailable ? (
                      <ArrowRight
                        className="h-4 w-4 shrink-0 text-[var(--color-aegean-deep)]"
                        aria-hidden="true"
                      />
                    ) : (
                      <KeyRound
                        className="h-3.5 w-3.5 shrink-0 text-[var(--color-warm-clay-fg)]"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </main>

      {activeSession ? (
        <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-[var(--color-aegean-border)] bg-[var(--color-limewash-white)]/95 px-4 pt-3 backdrop-blur">
          <div className="mx-auto max-w-4xl">
            <button
              type="button"
              onClick={() => navigate('/masa')}
              className="flex min-h-[52px] w-full items-center justify-between gap-3 rounded-[16px] bg-[var(--color-aegean-deep)] px-4 py-3 text-left text-[var(--color-limewash-white)] transition-[background-color,transform] duration-150 hover:bg-[var(--color-aegean-abyss)] active:scale-[0.99]"
            >
              <span className="min-w-0 truncate text-sm font-semibold">
                <strong className="font-bold">
                  {activeSession.table.name}
                </strong>{' '}
                <span className="text-white/90 tabular-nums">
                  · Kod: {activeSession.joinCode}
                </span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-bold">
                <span>Masama Dön</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>
          </div>
        </div>
      ) : null}

      <ClaimTableSheet
        table={claimTarget}
        submitting={claimSubmitting}
        errorMessage={claimError}
        onClose={() => {
          if (!claimSubmitting) {
            setClaimTarget(null);
          }
        }}
        onConfirm={handleConfirmClaim}
      />

      <JoinTableModal
        table={joinTarget}
        submitting={joinSubmitting}
        errorMessage={joinError}
        onClose={() => {
          if (!joinSubmitting) {
            setJoinTarget(null);
          }
        }}
        onSubmit={handleSubmitJoin}
      />
    </div>
  );
}
