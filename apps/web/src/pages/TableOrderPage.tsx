import {
  ArrowLeft,
  Check,
  Copy,
  KeyRound,
  LogOut,
  ShoppingBag,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ERROR_CODES,
  formatKurus,
  TABLE_ZONE_LABELS,
  type CustomerSessionState,
  type MenuCategoryDto,
  type MenuItemDto,
} from '@ayayogi/shared';
import {
  ApiClientError,
  createOrder,
  fetchCurrentSession,
  fetchMenu,
  leaveCurrentSession,
} from '../api/client';
import {
  clearTableSessionToken,
  getTableSessionToken,
} from '../api/storage';
import { RealtimeClient, type ConnectionState } from '../api/wsClient';
import { CartDrawer, type CartEntry } from '../components/CartDrawer';
import { ConnectionPill } from '../components/ConnectionPill';
import { MenuSection } from '../components/MenuSection';
import { Modal } from '../components/Modal';
import { OrdersList } from '../components/OrdersList';
import { ToastBanner, type ToastMessage } from '../components/ToastBanner';

type PageTab = 'menu' | 'orders';

export function TableOrderPage() {
  const navigate = useNavigate();
  const sessionToken = getTableSessionToken();

  const [session, setSession] = useState<CustomerSessionState | null>(null);
  const [categories, setCategories] = useState<MenuCategoryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [wsState, setWsState] = useState<ConnectionState>('connecting');

  const [activeTab, setActiveTab] = useState<PageTab>('menu');
  const [selectedCategoryId, setSelectedCategoryId] = useState('all');

  const [cart, setCart] = useState<Record<string, number>>({});
  const [note, setNote] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);

  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const toastIdRef = useRef(1);
  const showToast = useCallback((tone: ToastMessage['tone'], text: string) => {
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, tone, text });
  }, []);

  const redirectToTables = useCallback(
    (notice?: string) => {
      clearTableSessionToken();
      navigate('/', { replace: true, state: notice ? { notice } : undefined });
    },
    [navigate],
  );

  const loadAll = useCallback(async () => {
    if (!sessionToken) {
      navigate('/', { replace: true });
      return;
    }

    try {
      const [sessionData, menuData] = await Promise.all([
        fetchCurrentSession(sessionToken),
        fetchMenu(),
      ]);
      setSession(sessionData);
      setCategories(menuData);
    } catch (err) {
      if (
        err instanceof ApiClientError &&
        (err.code === ERROR_CODES.SESSION_CLOSED ||
          err.code === ERROR_CODES.SESSION_INVALID ||
          err.code === ERROR_CODES.SESSION_REQUIRED)
      ) {
        redirectToTables('Masa oturumunuz sona ermiş. Yeni bir masa seçebilirsiniz.');
        return;
      }
      showToast(
        'error',
        err instanceof Error ? err.message : 'Veriler yüklenemedi.',
      );
    } finally {
      setLoading(false);
    }
  }, [sessionToken, navigate, redirectToTables, showToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!sessionToken) {
      return;
    }

    const client = new RealtimeClient({
      subscription: { type: 'subscribe:session', sessionToken },
      onStateChange: setWsState,
      onReconnect: () => {
        void loadAll();
      },
      onEvent: (event) => {
        if (event.type === 'menu:updated') {
          setCategories((prev) =>
            prev.map((cat) => ({
              ...cat,
              items: cat.items.map((it) =>
                it.id === event.item.id ? event.item : it,
              ),
            })),
          );
          if (!event.item.isAvailable) {
            setCart((prev) => {
              if (!prev[event.item.id]) {
                return prev;
              }
              const next = { ...prev };
              delete next[event.item.id];
              return next;
            });
          }
        } else if (event.type === 'order:created') {
          setSession((prev) => {
            if (!prev) {
              return prev;
            }
            if (prev.orders.some((o) => o.id === event.order.id)) {
              return prev;
            }
            const nextOrders = [event.order, ...prev.orders];
            return {
              ...prev,
              orders: nextOrders,
              totalKurus: nextOrders.reduce((s, o) => s + o.totalKurus, 0),
            };
          });
        } else if (event.type === 'order:updated') {
          setSession((prev) => {
            if (!prev) {
              return prev;
            }
            const nextOrders = prev.orders.map((o) =>
              o.id === event.order.id ? event.order : o,
            );
            return { ...prev, orders: nextOrders };
          });
        } else if (event.type === 'session:closed') {
          const msg =
            event.reason === 'staff_released'
              ? 'Masanız personel tarafından müsait durumuna çekildi.'
              : 'Masadan ayrıldınız.';
          redirectToTables(msg);
        }
      },
    });

    client.start();
    return () => client.stop();
  }, [sessionToken, loadAll, redirectToTables]);

  const itemById = useMemo(() => {
    const map = new Map<string, MenuItemDto>();
    for (const cat of categories) {
      for (const item of cat.items) {
        map.set(item.id, item);
      }
    }
    return map;
  }, [categories]);

  const cartEntries: CartEntry[] = useMemo(() => {
    const list: CartEntry[] = [];
    for (const [itemId, quantity] of Object.entries(cart)) {
      const item = itemById.get(itemId);
      if (item && quantity > 0) {
        list.push({ item, quantity });
      }
    }
    return list;
  }, [cart, itemById]);

  const cartCount = cartEntries.reduce((s, e) => s + e.quantity, 0);
  const cartTotalKurus = cartEntries.reduce(
    (s, e) => s + e.item.priceKurus * e.quantity,
    0,
  );

  const handleIncrement = (itemId: string) => {
    setCart((prev) => ({
      ...prev,
      [itemId]: Math.min(50, (prev[itemId] ?? 0) + 1),
    }));
  };

  const handleDecrement = (itemId: string) => {
    setCart((prev) => {
      const current = prev[itemId] ?? 0;
      if (current <= 1) {
        const next = { ...prev };
        delete next[itemId];
        return next;
      }
      return { ...prev, [itemId]: current - 1 };
    });
  };

  const handleSubmitOrder = async () => {
    if (!sessionToken || cartEntries.length === 0) {
      return;
    }
    setOrderSubmitting(true);
    setOrderError(null);
    try {
      const order = await createOrder(sessionToken, {
        items: cartEntries.map((e) => ({
          menuItemId: e.item.id,
          quantity: e.quantity,
        })),
        note: note.trim(),
      });

      setSession((prev) => {
        if (!prev) {
          return prev;
        }
        if (prev.orders.some((o) => o.id === order.id)) {
          return prev;
        }
        const nextOrders = [order, ...prev.orders];
        return {
          ...prev,
          orders: nextOrders,
          totalKurus: nextOrders.reduce((s, o) => s + o.totalKurus, 0),
        };
      });

      setCart({});
      setNote('');
      setCartOpen(false);
      setActiveTab('orders');
      showToast('success', 'Siparişiniz alındı ve mutfağa iletildi.');
    } catch (err) {
      if (
        err instanceof ApiClientError &&
        err.code === ERROR_CODES.SESSION_CLOSED
      ) {
        redirectToTables('Masanız kapatıldığı için sipariş gönderilemedi.');
        return;
      }
      setOrderError(
        err instanceof ApiClientError
          ? err.message
          : 'Sipariş gönderilirken bir hata oluştu.',
      );
    } finally {
      setOrderSubmitting(false);
    }
  };

  const handleLeaveTable = async () => {
    if (!sessionToken) {
      return;
    }
    setLeaving(true);
    try {
      await leaveCurrentSession(sessionToken);
      redirectToTables('Masadan ayrıldınız.');
    } catch (err) {
      setLeaveModalOpen(false);
      showToast(
        'error',
        err instanceof ApiClientError
          ? err.message
          : 'Masadan ayrılırken bir hata oluştu.',
      );
    } finally {
      setLeaving(false);
    }
  };

  const handleCopyCode = async () => {
    if (!session) {
      return;
    }
    try {
      await navigator.clipboard.writeText(session.joinCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  if (loading || !session) {
    return (
      <div className="min-h-screen bg-[var(--bg-sand)] p-4">
        <div className="mx-auto max-w-4xl space-y-4">
          <div className="h-20 animate-pulse rounded-2xl bg-[var(--bg-surface-muted)]" />
          <div className="h-40 animate-pulse rounded-2xl bg-[var(--bg-surface-muted)]" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-sand)] pb-28">
      <header className="sticky top-0 z-20 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur">
        <div className="mx-auto max-w-4xl px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => navigate('/')}
                aria-label="Masalar listesine dön"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-sand)] text-[var(--text-ink)] hover:bg-[var(--bg-surface-muted)]"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div>
                <h1 className="text-base font-bold leading-tight text-[var(--text-ink)]">
                  {session.table.name}
                </h1>
                <p className="text-xs text-[var(--text-muted)]">
                  {TABLE_ZONE_LABELS[session.table.zone]}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <ConnectionPill state={wsState} />
              {session.orders.length === 0 ? (
                <button
                  type="button"
                  onClick={() => setLeaveModalOpen(true)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#ebc5ba] bg-[#fdf1ed] px-3 py-1 text-xs font-semibold text-[#8c2f16] hover:bg-[#fae2db]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Masadan Ayrıl
                </button>
              ) : null}
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-sand)] px-3 py-2">
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <KeyRound className="h-4 w-4 text-[var(--accent-aegean)]" />
              <span>
                Masa Kodu:{' '}
                <strong className="text-sm tracking-widest text-[var(--text-ink)] tabular-nums">
                  {session.joinCode}
                </strong>
              </span>
              <span className="hidden sm:inline">
                (Arkadaşlarınız bu kodla masaya katılabilir)
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-1 text-xs font-semibold text-[var(--text-ink)] hover:bg-[var(--bg-surface-muted)]"
            >
              {copiedCode ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#12613a]" />
                  Kopyalandı
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Kopyala
                </>
              )}
            </button>
          </div>

          <div
            role="tablist"
            aria-label="Masa görünümü sekmeleri"
            className="mt-3 grid grid-cols-2 gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'menu'}
              onClick={() => setActiveTab('menu')}
              className={`rounded-xl py-2 text-sm font-semibold transition-colors ${
                activeTab === 'menu'
                  ? 'bg-[var(--accent-aegean)] text-white'
                  : 'bg-[var(--bg-sand)] text-[var(--text-ink)] hover:bg-[var(--bg-surface-muted)]'
              }`}
            >
              Menü
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'orders'}
              onClick={() => setActiveTab('orders')}
              className={`rounded-xl py-2 text-sm font-semibold transition-colors ${
                activeTab === 'orders'
                  ? 'bg-[var(--accent-aegean)] text-white'
                  : 'bg-[var(--bg-sand)] text-[var(--text-ink)] hover:bg-[var(--bg-surface-muted)]'
              }`}
            >
              Siparişlerim ({session.orders.length})
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-5">
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

        {activeTab === 'menu' ? (
          <MenuSection
            categories={categories}
            selectedCategoryId={selectedCategoryId}
            onSelectCategory={setSelectedCategoryId}
            cart={cart}
            onIncrement={handleIncrement}
            onDecrement={handleDecrement}
          />
        ) : (
          <OrdersList
            orders={session.orders}
            totalKurus={session.totalKurus}
            onGoToMenu={() => setActiveTab('menu')}
          />
        )}
      </main>

      {cartCount > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 p-3 backdrop-blur">
          <div className="mx-auto max-w-4xl">
            <button
              type="button"
              onClick={() => {
                setOrderError(null);
                setCartOpen(true);
              }}
              className="flex w-full items-center justify-between rounded-2xl bg-[var(--accent-terracotta)] px-4 py-3.5 text-white hover:bg-[#ad4c2d]"
            >
              <span className="inline-flex items-center gap-2 text-sm font-bold">
                <ShoppingBag className="h-5 w-5" />
                Sepeti Onayla ({cartCount} ürün)
              </span>
              <span className="text-base font-bold tabular-nums">
                {formatKurus(cartTotalKurus)}
              </span>
            </button>
          </div>
        </div>
      ) : null}

      <CartDrawer
        open={cartOpen}
        entries={cartEntries}
        note={note}
        onNoteChange={setNote}
        onIncrement={handleIncrement}
        onDecrement={handleDecrement}
        onClear={() => {
          setCart({});
          setNote('');
          setCartOpen(false);
        }}
        onClose={() => {
          if (!orderSubmitting) {
            setCartOpen(false);
          }
        }}
        onSubmit={handleSubmitOrder}
        submitting={orderSubmitting}
        errorMessage={orderError}
      />

      <Modal
        open={leaveModalOpen}
        onClose={() => {
          if (!leaving) {
            setLeaveModalOpen(false);
          }
        }}
        title="Masadan Ayrıl"
        description="Henüz sipariş vermediğiniz için masayı boşaltıp başka bir masa seçebilirsiniz."
      >
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={() => setLeaveModalOpen(false)}
            disabled={leaving}
            className="flex-1 rounded-xl border border-[var(--border-subtle)] px-4 py-2.5 text-sm font-semibold text-[var(--text-ink)] hover:bg-[var(--bg-sand)]"
          >
            Vazgeç
          </button>
          <button
            type="button"
            onClick={handleLeaveTable}
            disabled={leaving}
            className="flex-1 rounded-xl bg-[var(--accent-terracotta)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#ad4c2d] disabled:opacity-60"
          >
            {leaving ? 'Çıkılıyor...' : 'Evet, Masayı Bırak'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
