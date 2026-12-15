import {
  ArrowRight,
  RefreshCw,
  ShieldCheck,
  Umbrella,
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
    <div className="min-h-screen bg-[var(--bg-sand)]">
      <header className="sticky top-0 z-20 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-aegean)] text-white">
              <Umbrella className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight text-[var(--text-ink)]">
                AyaYogi Beach
              </h1>
              <p className="text-xs text-[var(--text-muted)]">
                Çeşme · Masa Seçimi & Sipariş
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ConnectionPill state={wsState} />
            <Link
              to="/admin"
              className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-sand)] px-3 py-1 text-xs font-semibold text-[var(--text-ink)] hover:bg-[var(--bg-surface-muted)]"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-aegean)]" />
              Personel
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-5">
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

        {activeSession ? (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#9fcad3] bg-[#edf6f8] p-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--accent-aegean)]">
                Aktif Masa Oturumunuz Var
              </p>
              <p className="mt-0.5 text-sm font-bold text-[var(--text-ink)]">
                {activeSession.table.name} · Kod:{' '}
                <span className="tabular-nums">{activeSession.joinCode}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/masa')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-aegean)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-aegean-dark)]"
            >
              Masama Dön
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        <section className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[var(--text-ink)]">
              Müsait Masanızı Seçin
            </h2>
            <p className="text-sm text-[var(--text-muted)]">
              Boş bir masaya tıklayıp oturabilir veya dolu masaya 4 haneli kodla
              katılabilirsiniz.
            </p>
          </div>
          {!loading ? (
            <span className="rounded-full bg-[var(--status-available-bg)] px-3 py-1 text-xs font-bold text-[var(--status-available-fg)] tabular-nums">
              {availableCount} / {tables.length} Müsait
            </span>
          ) : null}
        </section>

        <div
          role="tablist"
          aria-label="Mekan bölgeleri"
          className="mb-5 flex gap-2 overflow-x-auto pb-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={zoneFilter === 'all'}
            onClick={() => setZoneFilter('all')}
            className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${
              zoneFilter === 'all'
                ? 'border-[var(--accent-aegean)] bg-[var(--accent-aegean)] text-white'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-ink)] hover:bg-[var(--bg-surface-muted)]'
            }`}
          >
            Tümü
          </button>
          {TABLE_ZONES.map((zone) => {
            const zoneAvail = tables.filter(
              (t) => t.zone === zone && t.status === 'available',
            ).length;
            return (
              <button
                key={zone}
                type="button"
                role="tab"
                aria-selected={zoneFilter === zone}
                onClick={() => setZoneFilter(zone)}
                className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  zoneFilter === zone
                    ? 'border-[var(--accent-aegean)] bg-[var(--accent-aegean)] text-white'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-ink)] hover:bg-[var(--bg-surface-muted)]'
                }`}
              >
                {TABLE_ZONE_LABELS[zone]}{' '}
                <span className="ml-1 opacity-75 tabular-nums">({zoneAvail})</span>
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
                className="h-28 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]"
              />
            ))}
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="rounded-2xl border border-[#ebc5ba] bg-[#fdf1ed] p-6 text-center"
          >
            <p className="text-sm font-semibold text-[#8c2f16]">{loadError}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                void loadData();
              }}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-aegean)] px-4 py-2 text-sm font-semibold text-white"
            >
              <RefreshCw className="h-4 w-4" />
              Tekrar Dene
            </button>
          </div>
        ) : filteredTables.length === 0 ? (
          <p
            role="status"
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-muted)]"
          >
            Bu bölgede gösterilecek masa bulunamadı.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {filteredTables.map((table) => {
              const isAvailable = table.status === 'available';
              return (
                <button
                  key={table.id}
                  type="button"
                  onClick={() => {
                    if (isAvailable) {
                      setClaimError(null);
                      setClaimTarget(table);
                    } else {
                      setJoinError(null);
                      setJoinTarget(table);
                    }
                  }}
                  className={`flex flex-col justify-between rounded-2xl border p-3.5 text-left transition-colors ${
                    isAvailable
                      ? 'border-[#b9dfc9] bg-[var(--bg-surface)] hover:border-[var(--accent-aegean)] hover:bg-[#fafdfc]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/75 hover:border-[#bbaea0]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-base font-bold text-[var(--text-ink)]">
                      {table.name}
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    {TABLE_ZONE_LABELS[table.zone]}
                  </p>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <TableStatusBadge status={table.status} />
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)] tabular-nums">
                      <Users className="h-3.5 w-3.5" />
                      {table.capacity}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </main>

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
