import gsap from 'gsap';
import { CheckCircle2, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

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
        className="pointer-events-auto mx-auto flex w-full max-w-[calc(28rem-2rem)] items-center justify-between gap-2.5 rounded-[14px] border border-[var(--color-olive-bay-border)] bg-[var(--color-olive-bay-bg)] px-4 py-3 text-[var(--color-olive-bay-fg)] shadow-[var(--shadow-sheet)]"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="text-sm font-semibold leading-snug">
            {renderedMessage}
          </span>
        </div>

        <button
          type="button"
          onClick={runExit}
          aria-label="Sipariş bildirimini kapat"
          className="-mr-1.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] opacity-80 transition-opacity hover:opacity-100"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
