import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  canManageMenuAvailability,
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
import { AdminLayout, type AdminView } from '../components/AdminLayout';
import { StaffMenuTab } from '../components/StaffMenuTab';
import { StaffOrdersTab } from '../components/StaffOrdersTab';
import { StaffQrTab } from '../components/StaffQrTab';
import { StaffTablesTab } from '../components/StaffTablesTab';
import type { ToastMessage } from '../components/ToastBanner';
import { playOrderChime } from '../utils/time';

export function StaffDashboardPage() {
  const navigate = useNavigate();
  const token = getStaffToken();

  const [user, setUser] = useState<StaffUserDto | null>(null);
  const [tables, setTables] = useState<TableStaffView[]>([]);
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [categories, setCategories] = useState<MenuCategoryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [wsState, setWsState] = useState<ConnectionState>('connecting');

  const [activeView, setActiveView] = useState<AdminView>('kds');
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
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
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 15_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!selectedTableId) {
      return;
    }
    const stillOccupied = tables.some(
      (t) => t.id === selectedTableId && t.status === 'occupied' && t.activeSession,
    );
    if (!stillOccupied) {
      setSelectedTableId(null);
    }
  }, [tables, selectedTableId]);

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
      if (selectedTableId === tableId) {
        setSelectedTableId(null);
      }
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
      <div className="kds-shell min-h-screen w-full bg-[var(--kds-canvas)] p-4">
        <div className="h-12 w-full animate-pulse rounded-[8px] border border-[var(--kds-border)] bg-[var(--kds-surface)]" />
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
          <div className="h-72 animate-pulse rounded-[8px] border border-[var(--kds-border)] bg-[var(--kds-surface)]" />
          <div className="h-72 animate-pulse rounded-[8px] border border-[var(--kds-border)] bg-[var(--kds-surface)]" />
        </div>
      </div>
    );
  }

  const isAdmin = canManageMenuAvailability(user.role);
  const pendingOrdersCount = orders.filter((o) => o.status !== 'delivered').length;
  const occupiedTablesCount = tables.filter((t) => t.status === 'occupied').length;

  return (
    <AdminLayout
      user={user}
      wsState={wsState}
      occupiedTablesCount={occupiedTablesCount}
      totalTablesCount={tables.length}
      pendingOrdersCount={pendingOrdersCount}
      activeView={activeView}
      isAdmin={isAdmin}
      onChangeView={setActiveView}
      soundEnabled={soundEnabled}
      onToggleSound={() => setSoundEnabled((v) => !v)}
      onLogout={() => {
        clearStaffToken();
        navigate('/admin/giris', { replace: true });
      }}
      toast={toast}
      onDismissToast={() => setToast(null)}
      lockViewportHeight={activeView === 'kds'}
    >
      {activeView === 'kds' ? (
        <div className="grid min-h-0 w-full flex-1 grid-cols-1 lg:grid-cols-[340px_minmax(0,1fr)] xl:grid-cols-[380px_minmax(0,1fr)]">
          <section
            aria-label="Masa kontrol şeridi"
            className="min-h-0 border-b border-[var(--kds-border)] lg:border-b-0 lg:border-r"
          >
            <StaffTablesTab
              tables={tables}
              orders={orders}
              role={user.role}
              nowMs={nowMs}
              selectedTableId={selectedTableId}
              onSelectTable={setSelectedTableId}
              releasingTableId={releasingTableId}
              onReleaseTable={handleReleaseTable}
            />
          </section>

          <section aria-label="Sipariş fişleri" className="min-h-0">
            <StaffOrdersTab
              orders={orders}
              role={user.role}
              nowMs={nowMs}
              highlightedTableId={selectedTableId}
              updatingOrderId={updatingOrderId}
              onUpdateStatus={handleUpdateOrderStatus}
            />
          </section>
        </div>
      ) : activeView === 'menu' && isAdmin ? (
        <div className="w-full flex-1 overflow-y-auto p-4">
          <StaffMenuTab
            categories={categories}
            updatingItemId={updatingItemId}
            onToggleAvailability={handleToggleMenuAvailability}
          />
        </div>
      ) : activeView === 'qr' && isAdmin ? (
        <div className="w-full flex-1 overflow-y-auto p-4">
          <StaffQrTab />
        </div>
      ) : null}
    </AdminLayout>
  );
}
