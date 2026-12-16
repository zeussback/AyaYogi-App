import {
  ArrowRight,
  KeyRound,
  Lock,
  RefreshCw,
  Sun,
  Umbrella,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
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
import { CustomerLayout } from '../components/CustomerLayout';
import { JoinTableModal } from '../components/JoinTableModal';
import { ToastBanner, type ToastMessage } from '../components/ToastBanner';

type ZoneFilter = 'all' | TableZone;

const ZONE_META: Record<
  TableZone,
  { title: string; Icon: typeof Umbrella }
> = {
  beach: { title: 'Sahil / Şezlong', Icon: Umbrella },
  restaurant: { title: 'Restoran', Icon: UtensilsCrossed },
  terrace: { title: 'Teras', Icon: Sun },
};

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
  const visibleZones = zoneFilter === 'all' ? TABLE_ZONES : [zoneFilter];

  return (
    <CustomerLayout
      wsState={wsState}
      showStaffLink
      activeTable={
        activeSession
          ? {
              name: activeSession.table.name,
              zoneLabel: TABLE_ZONE_LABELS[activeSession.table.zone],
              joinCode: activeSession.joinCode,
              onClickTable: () => navigate('/masa'),
            }
          : null
      }
    >
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

      <section className="mb-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-[24px] font-semibold leading-[1.15] tracking-[-0.02em] text-[var(--color-maritime-ink)]">
            Masanızı Seçin
          </h2>
          {!loading ? (
            <span className="inline-flex shrink-0 items-center gap-1.5 text-[13px] font-semibold text-[var(--color-olive-bay-fg)] tabular-nums">
              <span
                className="h-2 w-2 rounded-full bg-[var(--color-olive-bay-fg)]"
                aria-hidden="true"
              />
              {availableCount} / {tables.length} Müsait
            </span>
          ) : null}
        </div>
        <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--color-coastal-slate)]">
          Boş masaya dokunup oturabilir, dolu masaya 4 haneli kodla katılabilirsiniz.
        </p>
      </section>

      <div
        role="tablist"
        aria-label="Mekan bölgeleri"
        className="no-scrollbar sticky top-0 z-20 -mx-5 mb-5 flex gap-2 overflow-x-auto border-b border-[var(--color-sandstone-border)]/80 bg-[var(--color-sunlit-sand)]/95 px-5 py-2.5 backdrop-blur-sm"
      >
        <button
          type="button"
          role="tab"
          aria-selected={zoneFilter === 'all'}
          onClick={() => setZoneFilter('all')}
          className={`inline-flex min-h-[40px] shrink-0 items-center rounded-full border px-4 text-[13px] font-semibold transition-colors duration-150 ${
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
          const { title, Icon } = ZONE_META[zone];
          return (
            <button
              key={zone}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setZoneFilter(zone)}
              className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition-colors duration-150 ${
                selected
                  ? 'border-[var(--color-aegean-deep)] bg-[var(--color-aegean-deep)] text-[var(--color-limewash-white)]'
                  : 'border-[var(--color-sandstone-border)] bg-[var(--color-limewash-white)] text-[var(--color-maritime-ink)] hover:bg-[var(--color-stone-linen)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{title}</span>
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
          className="space-y-5"
        >
          <div className="h-5 w-36 animate-pulse rounded bg-[var(--color-stone-linen)]" />
          <div className="grid grid-cols-2 gap-2.5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="min-h-[104px] animate-pulse rounded-[16px] border border-[var(--color-sandstone-border)] bg-[var(--color-stone-linen)]"
              />
            ))}
          </div>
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
      ) : (
        <div className="space-y-6">
          {visibleZones.map((zone) => {
            const zoneTables = tables.filter((t) => t.zone === zone);
            if (zoneTables.length === 0) {
              return null;
            }
            const zoneAvail = zoneTables.filter(
              (t) => t.status === 'available',
            ).length;
            const { title, Icon } = ZONE_META[zone];

            return (
              <section key={zone} aria-label={title} className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-[9px] border border-[var(--color-sandstone-border)] bg-[var(--color-limewash-white)] text-[var(--color-aegean-deep)]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <h3 className="font-display text-[18px] font-semibold leading-none tracking-[-0.01em] text-[var(--color-maritime-ink)]">
                      {title}
                    </h3>
                  </div>
                  <span className="text-[13px] font-medium text-[var(--color-coastal-slate)] tabular-nums">
                    {zoneAvail}/{zoneTables.length} müsait
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {zoneTables.map((table) => {
                    const isAvailable = table.status === 'available';

                    if (!isAvailable) {
                      return (
                        <button
                          key={table.id}
                          type="button"
                          aria-label={`${table.name}, ${title}, ${table.capacity} kişilik, Dolu — 4 haneli kodla katılmak için dokunun`}
                          onClick={() => {
                            setJoinError(null);
                            setJoinTarget(table);
                          }}
                          className="flex min-h-[100px] flex-col justify-between rounded-[16px] border border-[#d8cebc] bg-[#ece5d7] p-3.5 text-left transition-[border-color,background-color,transform] duration-150 hover:border-[#b9a790] hover:bg-[#e7dfd0] active:scale-[0.985]"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-[15px] font-bold leading-snug text-[#4f433a]">
                              {table.name}
                            </span>
                            <Lock
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6e402f]"
                              aria-hidden="true"
                            />
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-1.5">
                            <span className="text-[13px] font-semibold text-[#6e402f]">
                              Dolu
                            </span>
                            <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#4f433a]">
                              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Kodla</span>
                            </span>
                          </div>
                        </button>
                      );
                    }

                    return (
                      <button
                        key={table.id}
                        type="button"
                        aria-label={`${table.name}, ${title}, ${table.capacity} kişilik, Müsait — oturmak için dokunun`}
                        onClick={() => {
                          setClaimError(null);
                          setClaimTarget(table);
                        }}
                        className="flex min-h-[100px] flex-col justify-between rounded-[16px] border border-[var(--color-sandstone-border)] bg-[var(--color-limewash-white)] p-3.5 text-left shadow-[0_6px_16px_-10px_rgba(22,36,43,0.14)] transition-[border-color,box-shadow,transform] duration-150 hover:-translate-y-0.5 hover:border-[var(--color-aegean-deep)] hover:shadow-[0_10px_22px_-10px_rgba(14,90,107,0.2)] active:scale-[0.98]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[16px] font-bold leading-snug text-[var(--color-maritime-ink)]">
                            {table.name}
                          </span>
                          <span className="inline-flex shrink-0 items-center gap-1 pt-0.5 text-[13px] font-semibold text-[var(--color-coastal-slate)] tabular-nums">
                            <Users className="h-3.5 w-3.5" aria-hidden="true" />
                            {table.capacity}
                          </span>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--color-olive-bay-fg)]">
                            <span
                              className="h-2 w-2 rounded-full bg-[var(--color-olive-bay-fg)]"
                              aria-hidden="true"
                            />
                            Müsait
                          </span>
                          <ArrowRight
                            className="h-4 w-4 shrink-0 text-[var(--color-aegean-deep)]"
                            aria-hidden="true"
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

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
    </CustomerLayout>
  );
}
