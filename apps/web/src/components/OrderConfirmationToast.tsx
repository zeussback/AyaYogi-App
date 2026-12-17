import gsap from 'gsap';
import { X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import checkmarkAnimation from '../animations/checkmark.lottie';
import { LottieIcon } from './LottieIcon';

interface OrderConfirmationToastProps {
  message: string | null;
  triggerKey: number;
  onDismiss: () => void;
}

export function OrderConfirmationToast({
  message,
  triggerKey,
  onDismiss,
}: OrderConfirmationToastProps) {
  const [renderedMessage, setRenderedMessage] = useState<string | null>(message);
  const toastRef = useRef<HTMLDivElement>(null);
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;
  const exitingRef = useRef(false);

  const runExit = useCallback(() => {
    const el = toastRef.current;
    if (!el || exitingRef.current) {
      return;
    }
    exitingRef.current = true;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    gsap.killTweensOf(el);
    gsap.to(el, {
      y: reduced ? 0 : -16,
      opacity: 0,
      duration: reduced ? 0 : 0.25,
      ease: 'power2.out',
      onComplete: () => {
        exitingRef.current = false;
        setRenderedMessage(null);
        onDismissRef.current();
      },
    });
  }, []);

  useEffect(() => {
    if (!message) {
      if (renderedMessage && toastRef.current && !exitingRef.current) {
        runExit();
      }
      return;
    }

    exitingRef.current = false;
    setRenderedMessage(message);
  }, [message, triggerKey, renderedMessage, runExit]);

  useEffect(() => {
    const el = toastRef.current;
    if (!renderedMessage || !el) {
      return;
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    gsap.killTweensOf(el);
    gsap.fromTo(
      el,
      { y: reduced ? 0 : -20, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: reduced ? 0 : 0.25,
        ease: 'power2.out',
      },
    );

    const timer = window.setTimeout(() => {
      runExit();
    }, 4000);

    return () => {
      window.clearTimeout(timer);
      gsap.killTweensOf(el);
    };
  }, [renderedMessage, triggerKey, runExit]);

  if (!renderedMessage) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-40 px-4">
      <div
        ref={toastRef}
        role="status"
        aria-live="polite"
        className="pointer-events-auto relative mx-auto flex w-full max-w-[336px] flex-col items-center rounded-[20px] border border-[var(--color-olive-bay-border)] bg-[var(--color-limewash-white)] px-5 pt-4 pb-4 text-center shadow-[var(--shadow-sheet)]"
      >
        <button
          type="button"
          onClick={runExit}
          aria-label="Sipariş bildirimini kapat"
          className="absolute top-2.5 right-2.5 inline-flex h-9 w-9 items-center justify-center rounded-[10px] text-[var(--color-coastal-slate)] transition-colors hover:bg-[var(--color-stone-linen)] hover:text-[var(--color-maritime-ink)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex h-[104px] w-[104px] items-center justify-center rounded-full bg-[var(--color-olive-bay-bg)]/80">
          <LottieIcon
            key={triggerKey}
            src={checkmarkAnimation}
            size={96}
            loop={false}
            reducedMotionFrame="end"
          />
        </div>

        <p className="font-display mt-2.5 text-[18px] font-semibold leading-snug text-[var(--color-maritime-ink)]">
          Siparişiniz Alındı
        </p>
        <p className="mt-1 text-[13px] font-medium leading-snug text-[var(--color-coastal-slate)]">
          {renderedMessage}
        </p>
      </div>
    </div>
  );
}
