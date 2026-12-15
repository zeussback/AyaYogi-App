import {
  ClipboardList,
  LogOut,
  QrCode,
  ShieldCheck,
  UtensilsCrossed,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  canManageMenuAvailability,
  STAFF_ROLE_LABELS,
  type MenuCategoryDto,
  type OrderDto,
  type StaffUserDto,
  type TableStaffView,
} from '@ayayogi/shared';
import {
  ApiClientError,
  fetchMenu,
  fetchStaffDashboard,
  fetchStaffMe,
  releaseTable,
  updateMenuAvailability,
  updateOrderStatus,
} from '../api/client';
import { clearStaffToken, getStaffToken } from '../api/storage';
import { RealtimeClient, type ConnectionState } from '../api/wsClient';
import { ConnectionPill } from '../components/ConnectionPill';
import { StaffMenuTab } from '../components/StaffMenuTab';
import { StaffOrdersTab } from '../components/StaffOrdersTab';
import { StaffQrTab } from '../components/StaffQrTab';
import { StaffTablesTab } from '../components/StaffTablesTab';
import { ToastBanner, type ToastMessage } from '../components/ToastBanner';
import { playOrderChime } from '../utils/time';

type StaffTab = 'orders' | 'tables' | 'menu' | 'qr';

export function StaffDashboardPage() {
  const navigate = useNavigate();
  const token = getStaffToken();

  const [user, setUser] = useState<StaffUserDto | null>(null);
  const [tables, setTables] = useState<TableStaffView[]>([]);
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [categories, setCategories] = useState<MenuCategoryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [wsState, setWsState] = useState<ConnectionState>('connecting');

  const [activeTab, setActiveTab] = useState<StaffTab>('orders');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [releasingTableId, setReleasingTableId] = useState<string | null>(null);
  const [updatingItemId, setUpdatingItemId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const toastIdRef = useRef(1);
  const showToast = useCallback((tone: ToastMessage['tone'], text: string) => {
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, tone, text });
  }, []);

  const handleUnauthorized = useCallback(() => {
    clearStaffToken();
    navigate('/admin/giris', { replace: true });
  }, [navigate]);

  const refreshDashboard = useCallback(async () => {
    if (!token) {
      handleUnauthorized();
      return;
    }
    try {
      const dash = await fetchStaffDashboard(token);
      setTables(dash.tables);
      setOrders(dash.orders);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        handleUnauthorized();
      }
    }
  }, [token, handleUnauthorized]);

  useEffect(() => {
    if (!token) {
      handleUnauthorized();
      return;
    }

    let cancelled = false;
    async function init() {
      try {
        const [me, dash] = await Promise.all([
          fetchStaffMe(token!),
          fetchStaffDashboard(token!),
        ]);
        if (cancelled) {
          return;
        }
        setUser(me);
        setTables(dash.tables);
        setOrders(dash.orders);

        if (canManageMenuAvailability(me.role)) {
          const menuData = await fetchMenu();
          if (!cancelled) {
            setCategories(menuData);
          }
        }
      } catch (err) {
        if (err instanceof ApiClientError && err.status === 401) {
          handleUnauthorized();
          return;
        }
        showToast(
          'error',
          err instanceof Error ? err.message : 'Panel yüklenemedi.',
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void init();
    return () => {
      cancelled = true;
    };
  }, [token, handleUnauthorized, showToast]);

  useEffect(() => {
    if (!token || !user) {
      return;
    }

    const client = new RealtimeClient({
      subscription: { type: 'subscribe:staff', token },
      onStateChange: setWsState,
      onReconnect: () => {
        void refreshDashboard();
      },
      onEvent: (event) => {
        if (event.type === 'tables:updated') {
          void refreshDashboard();
        } else if (event.type === 'order:created') {
          setOrders((prev) =>
            prev.some((o) => o.id === event.order.id)
              ? prev
              : [event.order, ...prev],
          );
          void refreshDashboard();
          if (soundEnabledRef.current) {
            playOrderChime();
          }
          showToast('info', `${event.order.tableName} yeni sipariş verdi.`);
        } else if (event.type === 'order:updated') {
          setOrders((prev) =>
            prev.map((o) => (o.id === event.order.id ? event.order : o)),
          );
        } else if (event.type === 'menu:updated') {
          setCategories((prev) =>
            prev.map((cat) => ({
              ...cat,
              items: cat.items.map((it) =>
                it.id === event.item.id ? event.item : it,
              ),
            })),
          );
        } else if (event.type === 'error' && event.code === 'UNAUTHORIZED') {
          handleUnauthorized();
        }
      },
    });

    client.start();
    return () => client.stop();
  }, [token, user, refreshDashboard, handleUnauthorized, showToast]);

  const handleUpdateOrderStatus = async (
    orderId: string,
    nextStatus: 'preparing' | 'delivered',
  ) => {
    if (!token) {
      return;
    }
    setUpdatingOrderId(orderId);
    try {
      const updated = await updateOrderStatus(token, orderId, nextStatus);
      setOrders((prev) =>
        prev.map((o) => (o.id === updated.id ? updated : o)),
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof ApiClientError
          ? err.message
          : 'Sipariş güncellenemedi.',
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleReleaseTable = async (tableId: string) => {
    if (!token) {
      return;
    }
    setReleasingTableId(tableId);
    try {
      await releaseTable(token, tableId);
      await refreshDashboard();
      showToast('success', 'Masa tekrar müsait durumuna çekildi.');
    } catch (err) {
      showToast(
        'error',
        err instanceof ApiClientError ? err.message : 'Masa boşaltılamadı.',
      );
    } finally {
      setReleasingTableId(null);
    }
  };

  const handleToggleMenuAvailability = async (
    itemId: string,
    nextAvailable: boolean,
  ) => {
    if (!token) {
      return;
    }
    setUpdatingItemId(itemId);
    try {
      const updatedItem = await updateMenuAvailability(
        token,
        itemId,
        nextAvailable,
      );
      setCategories((prev) =>
        prev.map((cat) => ({
          ...cat,
          items: cat.items.map((it) =>
            it.id === updatedItem.id ? updatedItem : it,
          ),
        })),
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof ApiClientError ? err.message : 'Menü güncellenemedi.',
      );
    } finally {
      setUpdatingItemId(null);
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-[var(--bg-sand)] p-4">
        <div className="mx-auto max-w-5xl space-y-4">
          <div className="h-20 animate-pulse rounded-2xl bg-[var(--bg-surface-muted)]" />
          <div className="h-48 animate-pulse rounded-2xl bg-[var(--bg-surface-muted)]" />
        </div>
      </div>
    );
  }

  const isAdmin = canManageMenuAvailability(user.role);
  const activeOrdersCount = orders.filter((o) => o.status !== 'delivered').length;
  const occupiedTablesCount = tables.filter((t) => t.status === 'occupied').length;

  const tabs: Array<{ key: StaffTab; label: string; icon: typeof ClipboardList }> = [
    {
      key: 'orders',
      label: `Siparişler (${activeOrdersCount})`,
      icon: ClipboardList,
    },
    {
      key: 'tables',
      label: `Masalar (${occupiedTablesCount}/${tables.length})`,
      icon: ShieldCheck,
    },
    ...(isAdmin
      ? [
          {
            key: 'menu' as const,
            label: 'Menü Stok',
            icon: UtensilsCrossed,
          },
          {
            key: 'qr' as const,
            label: 'Mekan QR',
            icon: QrCode,
          },
        ]
      : []),
  ];

  return (
    <div className="min-h-screen bg-[var(--bg-sand)]">
      <header className="no-print sticky top-0 z-20 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur">
        <div className="mx-auto max-w-5xl px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-[var(--text-ink)]">
                  AyaYogi Personel Paneli
                </h1>
                <span className="rounded-full bg-[#edf6f8] px-2.5 py-0.5 text-xs font-bold text-[var(--accent-aegean)]">
                  {STAFF_ROLE_LABELS[user.role]}
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                {user.displayName} (@{user.username})
              </p>
            </div>

            <div className="flex items-center gap-2">
              <ConnectionPill state={wsState} />
              <button
                type="button"
                onClick={() => setSoundEnabled((v) => !v)}
                aria-label={
                  soundEnabled
                    ? 'Sipariş bildirim sesini kapat'
                    : 'Sipariş bildirim sesini aç'
                }
                title={soundEnabled ? 'Ses açık' : 'Ses kapalı'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-sand)] text-[var(--text-ink)] hover:bg-[var(--bg-surface-muted)]"
              >
                {soundEnabled ? (
                  <Volume2 className="h-4 w-4 text-[var(--accent-aegean)]" />
                ) : (
                  <VolumeX className="h-4 w-4 text-[var(--text-muted)]" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  clearStaffToken();
                  navigate('/admin/giris', { replace: true });
                }}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-sand)] px-3 py-1 text-xs font-semibold text-[var(--text-ink)] hover:bg-[var(--bg-surface-muted)]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Çıkış
              </button>
            </div>
          </div>

          <nav
            aria-label="Personel paneli sekmeleri"
            className="mt-3 flex gap-2 overflow-x-auto pb-1"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                    activeTab === tab.key
                      ? 'bg-[var(--accent-aegean)] text-white'
                      : 'bg-[var(--bg-sand)] text-[var(--text-ink)] hover:bg-[var(--bg-surface-muted)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-5">
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

        {activeTab === 'orders' ? (
          <StaffOrdersTab
            orders={orders}
            role={user.role}
            updatingOrderId={updatingOrderId}
            onUpdateStatus={handleUpdateOrderStatus}
          />
        ) : activeTab === 'tables' ? (
          <StaffTablesTab
            tables={tables}
            orders={orders}
            role={user.role}
            releasingTableId={releasingTableId}
            onReleaseTable={handleReleaseTable}
          />
        ) : activeTab === 'menu' && isAdmin ? (
          <StaffMenuTab
            categories={categories}
            updatingItemId={updatingItemId}
            onToggleAvailability={handleToggleMenuAvailability}
          />
        ) : activeTab === 'qr' && isAdmin ? (
          <StaffQrTab />
        ) : null}
      </main>
    </div>
  );
}
