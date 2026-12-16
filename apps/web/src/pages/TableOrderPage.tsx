import gsap from 'gsap';
import { ShoppingBag } from 'lucide-react';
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
import { CustomerLayout } from '../components/CustomerLayout';
import { MenuSection } from '../components/MenuSection';
import { Modal } from '../components/Modal';
import { OrderConfirmationToast } from '../components/OrderConfirmationToast';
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
  const [orderConfirmToast, setOrderConfirmToast] = useState<{
    key: number;
    message: string;
  } | null>(null);

  const cartBarRef = useRef<HTMLButtonElement>(null);
  const cartTextRef = useRef<HTMLSpanElement>(null);
  const prevCartCountRef = useRef(0);

  const toastIdRef = useRef(1);
  const showToast = useCallback((tone: ToastMessage['tone'], text: string) => {
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, tone, text });
  }, []);

  const confirmKeyRef = useRef(1);
  const showOrderConfirmation = useCallback((message: string) => {
    confirmKeyRef.current += 1;
    setOrderConfirmToast({ key: confirmKeyRef.current, message });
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

  useEffect(() => {
    const prevCount = prevCartCountRef.current;
    prevCartCountRef.current = cartCount;

    const barEl = cartBarRef.current;
    const textEl = cartTextRef.current;
    if (!barEl || cartCount <= 0) {
      return;
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      return;
    }

    gsap.killTweensOf([barEl, textEl]);
    if (prevCount === 0) {
      gsap.fromTo(
        barEl,
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.25, ease: 'power2.out' },
      );
    } else if (prevCount !== cartCount) {
      gsap.fromTo(
        barEl,
        { scale: 0.97 },
        { scale: 1, duration: 0.25, ease: 'power2.out' },
      );
      if (textEl) {
        gsap.fromTo(
          textEl,
          { opacity: 0.72 },
          { opacity: 1, duration: 0.25, ease: 'power2.out' },
        );
      }
    }
  }, [cartCount]);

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
      showOrderConfirmation('Siparişiniz alındı ve mutfağa iletildi.');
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
      <CustomerLayout wsState={wsState} onBack={() => navigate('/')}>
        <div className="space-y-4">
          <div className="h-24 animate-pulse rounded-[18px] border border-[var(--color-sandstone-border)] bg-[var(--color-stone-linen)]" />
          <div className="h-44 animate-pulse rounded-[18px] border border-[var(--color-sandstone-border)] bg-[var(--color-stone-linen)]" />
        </div>
      </CustomerLayout>
    );
  }

  return (
    <CustomerLayout
      wsState={wsState}
      onBack={() => navigate('/')}
      onLeaveTable={
        session.orders.length === 0 ? () => setLeaveModalOpen(true) : undefined
      }
      bottomPaddingClass={cartCount > 0 ? 'pb-28' : 'pb-10'}
      activeTable={{
        name: session.table.name,
        zoneLabel: TABLE_ZONE_LABELS[session.table.zone],
        joinCode: session.joinCode,
        onCopyCode: handleCopyCode,
        copiedCode,
      }}
      subHeader={
        <div
          role="tablist"
          aria-label="Masa görünümü sekmeleri"
          className="grid grid-cols-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'menu'}
            onClick={() => setActiveTab('menu')}
            className={`min-h-[46px] border-b-2 text-[14px] transition-colors duration-150 ${
              activeTab === 'menu'
                ? 'border-[var(--color-aegean-deep)] font-bold text-[var(--color-aegean-deep)]'
                : 'border-transparent font-medium text-[var(--color-coastal-slate)] hover:text-[var(--color-maritime-ink)]'
            }`}
          >
            Menü
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'orders'}
            onClick={() => setActiveTab('orders')}
            className={`min-h-[46px] border-b-2 text-[14px] tabular-nums transition-colors duration-150 ${
              activeTab === 'orders'
                ? 'border-[var(--color-aegean-deep)] font-bold text-[var(--color-aegean-deep)]'
                : 'border-transparent font-medium text-[var(--color-coastal-slate)] hover:text-[var(--color-maritime-ink)]'
            }`}
          >
            Siparişlerim ({session.orders.length})
          </button>
        </div>
      }
    >
      <OrderConfirmationToast
        message={orderConfirmToast?.message ?? null}
        triggerKey={orderConfirmToast?.key ?? 0}
        onDismiss={() => setOrderConfirmToast(null)}
      />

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

      {cartCount > 0 ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-5 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            ref={cartBarRef}
            type="button"
            onClick={() => {
              setOrderError(null);
              setCartOpen(true);
            }}
            className="pointer-events-auto mx-auto flex min-h-[54px] w-full max-w-[calc(28rem-2.5rem)] items-center justify-between gap-2 rounded-[16px] bg-[var(--color-cesme-terracotta)] px-4 text-[var(--color-limewash-white)] shadow-[0_14px_28px_-10px_rgba(140,47,22,0.55)] transition-[background-color,transform] duration-150 hover:bg-[var(--color-terracotta-baked)] active:scale-[0.99]"
          >
            <span
              ref={cartTextRef}
              className="inline-flex min-w-0 items-center gap-2 text-[14px] font-bold tabular-nums"
            >
              <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">
                Sepeti Görüntüle • {cartCount} Ürün •{' '}
                {formatKurus(cartTotalKurus)}
              </span>
            </span>
          </button>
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
        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => setLeaveModalOpen(false)}
            disabled={leaving}
            className="min-h-[52px] flex-1 rounded-[12px] border border-[var(--color-sandstone-border)] bg-[var(--color-limewash-white)] px-4 text-[15px] font-semibold text-[var(--color-maritime-ink)] transition-[background-color,transform] duration-150 hover:bg-[var(--color-sunlit-sand)] active:scale-[0.99] disabled:opacity-50"
          >
            Vazgeç
          </button>
          <button
            type="button"
            onClick={handleLeaveTable}
            disabled={leaving}
            className="min-h-[52px] flex-1 rounded-[12px] bg-[var(--color-cesme-terracotta)] px-4 text-[15px] font-semibold text-[var(--color-limewash-white)] transition-[background-color,transform] duration-150 hover:bg-[var(--color-terracotta-baked)] active:scale-[0.99] disabled:opacity-60"
          >
            {leaving ? 'Çıkılıyor...' : 'Evet, Masayı Bırak'}
          </button>
        </div>
      </Modal>
    </CustomerLayout>
  );
}
