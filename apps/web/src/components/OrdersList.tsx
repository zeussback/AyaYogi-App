import gsap from 'gsap';
import { useEffect, useRef, useState } from 'react';
import { formatKurus, type OrderDto, type OrderStatus } from '@ayayogi/shared';
import emptyPlateAnimation from '../animations/emptyPlate.lottie';
import prepareFoodAnimation from '../animations/prepareFood.lottie';
import servedPlateAnimation from '../animations/servedPlate.lottie';
import waitingAnimation from '../animations/waiting.lottie';
import { formatTimeTR } from '../utils/time';
import { LottieIcon } from './LottieIcon';
import { OrderStatusBadge } from './StatusBadge';

const ORDER_STATUS_META: Record<
  OrderStatus,
  { tileClassName: string; hint: string }
> = {
  new: {
    tileClassName:
      'border-[var(--color-terracotta-border)] bg-[var(--color-terracotta-blush)] text-[var(--color-terracotta-ink)]',
    hint: 'Mutfağa iletildi, sırada',
  },
  preparing: {
    tileClassName:
      'border-[var(--color-sun-ochre-border)] bg-[var(--color-sun-ochre-bg)]',
    hint: 'Mutfağımızda hazırlanıyor',
  },
  delivered: {
    tileClassName:
      'border-[var(--color-olive-bay-border)] bg-[var(--color-olive-bay-bg)]',
    hint: 'Masanıza servis edildi',
  },
};

function renderStatusLottie(status: OrderStatus) {
  switch (status) {
    case 'preparing':
      return <LottieIcon key="preparing" src={prepareFoodAnimation} size={36} loop />;
    case 'delivered':
      return (
        <LottieIcon
          key="delivered"
          src={servedPlateAnimation}
          width={38}
          height={30}
          loop
        />
      );
    case 'new':
      return <LottieIcon key="new" src={waitingAnimation} size={34} loop />;
  }
}

function OrderCard({
  order,
  orderNumber,
}: {
  order: OrderDto;
  orderNumber: number;
}) {
  const statusMeta = ORDER_STATUS_META[order.status];
  const prevStatusRef = useRef<OrderStatus>(order.status);
  const [exitingStatus, setExitingStatus] = useState<OrderStatus | null>(null);

  const tileRef = useRef<HTMLDivElement>(null);
  const exitingLayerRef = useRef<HTMLDivElement>(null);
  const activeLayerRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);
  const badgeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prevStatusRef.current === order.status) {
      return;
    }

    const previous = prevStatusRef.current;
    prevStatusRef.current = order.status;

    const reduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      setExitingStatus(null);
      return;
    }

    setExitingStatus(previous);

    const tileEl = tileRef.current;
    const activeEl = activeLayerRef.current;
    const hintEl = hintRef.current;
    const badgeEl = badgeRef.current;

    const targets = [tileEl, activeEl, hintEl, badgeEl].filter(Boolean);
    gsap.killTweensOf(targets);

    if (activeEl) {
      gsap.fromTo(
        activeEl,
        { opacity: 0, scale: 0.72, y: 6 },
        {
          opacity: 1,
          scale: 1,
          y: 0,
          duration: 0.36,
          delay: 0.08,
          ease: 'back.out(1.4)',
        },
      );
    }

    if (tileEl) {
      gsap.fromTo(
        tileEl,
        { scale: 0.94 },
        { scale: 1, duration: 0.34, ease: 'power2.out' },
      );
    }

    if (hintEl) {
      gsap.fromTo(
        hintEl,
        { opacity: 0, y: 4 },
        { opacity: 1, y: 0, duration: 0.28, ease: 'power2.out' },
      );
    }

    if (badgeEl) {
      gsap.fromTo(
        badgeEl,
        { opacity: 0.6, scale: 0.94 },
        { opacity: 1, scale: 1, duration: 0.28, ease: 'power2.out' },
      );
    }

    return () => {
      gsap.killTweensOf(targets);
    };
  }, [order.status]);

  useEffect(() => {
    const exitingEl = exitingLayerRef.current;
    if (!exitingStatus || !exitingEl) {
      return;
    }

    gsap.killTweensOf(exitingEl);
    gsap.fromTo(
      exitingEl,
      { opacity: 1, scale: 1, y: 0 },
      {
        opacity: 0,
        scale: 0.72,
        y: -5,
        duration: 0.24,
        ease: 'power2.in',
        onComplete: () => {
          setExitingStatus(null);
        },
      },
    );

    return () => {
      gsap.killTweensOf(exitingEl);
    };
  }, [exitingStatus]);

  return (
    <li className="rounded-[16px] border border-[var(--color-sandstone-border)] bg-[var(--color-limewash-white)] p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            ref={tileRef}
            className={`relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[12px] border transition-[background-color,border-color] duration-300 ease-out ${statusMeta.tileClassName}`}
          >
            {exitingStatus !== null ? (
              <div
                ref={exitingLayerRef}
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                {renderStatusLottie(exitingStatus)}
              </div>
            ) : null}
            <div
              ref={activeLayerRef}
              className="absolute inset-0 flex items-center justify-center"
            >
              {renderStatusLottie(order.status)}
            </div>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[15px] font-bold text-[var(--color-maritime-ink)]">
                Sipariş #{orderNumber}
              </span>
              <span className="text-xs font-medium text-[var(--color-coastal-slate)] tabular-nums">
                {formatTimeTR(order.createdAt)}
              </span>
            </div>
            <p
              ref={hintRef}
              className="mt-0.5 truncate text-xs font-medium text-[var(--color-coastal-slate)]"
            >
              {statusMeta.hint}
            </p>
          </div>
        </div>

        <div ref={badgeRef} className="shrink-0">
          <OrderStatusBadge status={order.status} />
        </div>
      </div>

      <ul className="mt-3 space-y-2 border-t border-[var(--color-sandstone-border)] pt-3">
        {order.items.map((item) => (
          <li
            key={item.id}
            className="flex items-center justify-between gap-3 text-sm"
          >
            <span className="text-[var(--color-maritime-ink)]">
              <strong className="font-bold tabular-nums">
                {item.quantity}×
              </strong>{' '}
              {item.name}
            </span>
            <span className="shrink-0 font-medium text-[var(--color-coastal-slate)] tabular-nums">
              {formatKurus(item.unitPriceKurus * item.quantity)}
            </span>
          </li>
        ))}
      </ul>

      {order.note ? (
        <p className="mt-3 rounded-[10px] border border-[var(--color-sun-ochre-border)] bg-[var(--color-sun-ochre-bg)] px-3 py-2 text-xs font-medium text-[var(--color-sun-ochre-fg)]">
          Not: {order.note}
        </p>
      ) : null}

      <div className="mt-3 flex items-center justify-between border-t border-[var(--color-sandstone-border)] pt-3">
        <span className="text-xs font-semibold text-[var(--color-coastal-slate)]">
          Sipariş Toplamı
        </span>
        <span className="text-[15px] font-bold text-[var(--color-maritime-ink)] tabular-nums">
          {formatKurus(order.totalKurus)}
        </span>
      </div>
    </li>
  );
}

interface OrdersListProps {
  orders: OrderDto[];
  totalKurus: number;
  onGoToMenu: () => void;
}

export function OrdersList({
  orders,
  totalKurus,
  onGoToMenu,
}: OrdersListProps) {
  if (orders.length === 0) {
    return (
      <div
        role="status"
        className="rounded-[16px] border border-[var(--color-sandstone-border)] bg-[var(--color-limewash-white)] px-6 py-10 text-center"
      >
        <div className="mx-auto flex h-[112px] w-[112px] items-center justify-center rounded-full border border-[var(--color-sandstone-border)] bg-[var(--color-sunlit-sand)]">
          <LottieIcon
            src={emptyPlateAnimation}
            size={104}
            loop
            speed={0.9}
          />
        </div>
        <h3 className="font-display mt-4 text-[20px] font-semibold text-[var(--color-maritime-ink)]">
          Henüz sipariş vermediniz
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-coastal-slate)]">
          Menüden ürün ekleyerek masanız için ilk siparişinizi verebilirsiniz.
        </p>
        <button
          type="button"
          onClick={onGoToMenu}
          className="mt-5 inline-flex min-h-[48px] items-center justify-center rounded-[12px] bg-[var(--color-aegean-deep)] px-5 text-sm font-semibold text-[var(--color-limewash-white)] transition-[background-color,transform] duration-150 hover:bg-[var(--color-aegean-abyss)] active:scale-[0.99]"
        >
          Menüye Dön
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 rounded-[16px] border border-[var(--color-aegean-border)] bg-[var(--color-aegean-mist)] px-4 py-4">
        <div className="min-w-0">
          <p className="text-[15px] font-bold text-[var(--color-maritime-ink)]">
            Masa Toplam Adisyonu
          </p>
          <p className="mt-0.5 text-xs font-medium text-[var(--color-coastal-slate)]">
            {orders.length} sipariş · Ödeme kasada / garson ile yapılır
          </p>
        </div>
        <p className="shrink-0 text-[22px] font-bold text-[var(--color-aegean-deep)] tabular-nums">
          {formatKurus(totalKurus)}
        </p>
      </div>

      <ul className="space-y-3">
        {orders.map((order, idx) => (
          <OrderCard
            key={order.id}
            order={order}
            orderNumber={orders.length - idx}
          />
        ))}
      </ul>
    </div>
  );
}
