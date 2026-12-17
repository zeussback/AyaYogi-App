import { lazy, Suspense, useEffect, useState } from 'react';

const LazyLottiePlayer = lazy(() => import('./LottiePlayer'));

export interface LottieIconProps {
  src: string;
  size?: number;
  width?: number;
  height?: number;
  loop?: boolean;
  autoplay?: boolean;
  speed?: number;
  reducedMotionFrame?: 'start' | 'end';
  className?: string;
  label?: string;
}

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function getPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

/**
 * Lightweight lazy-loading wrapper that reserves explicit dimensions and
 * pauses playback automatically when prefers-reduced-motion is active.
 */
export function LottieIcon({
  src,
  size = 40,
  width,
  height,
  loop = true,
  autoplay = true,
  speed = 1,
  reducedMotionFrame,
  className = '',
  label,
}: LottieIconProps) {
  const [reducedMotion, setReducedMotion] = useState<boolean>(
    getPrefersReducedMotion,
  );

  const resolvedWidth = width ?? size;
  const resolvedHeight = height ?? size;
  const targetReducedFrame = reducedMotionFrame ?? (loop ? 'start' : 'end');

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const mediaQuery = window.matchMedia(REDUCED_MOTION_QUERY);
    setReducedMotion(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      setReducedMotion(event.matches);
    };

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }

    mediaQuery.addListener(handleChange);
    return () => mediaQuery.removeListener(handleChange);
  }, []);

  const accessibilityProps = label
    ? { role: 'img' as const, 'aria-label': label }
    : { 'aria-hidden': true as const };

  return (
    <span
      style={{ width: resolvedWidth, height: resolvedHeight }}
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden ${className}`.trim()}
      {...accessibilityProps}
    >
      <Suspense fallback={null}>
        <LazyLottiePlayer
          src={src}
          loop={loop}
          autoplay={autoplay}
          speed={speed}
          reducedMotion={reducedMotion}
          targetReducedFrame={targetReducedFrame}
        />
      </Suspense>
    </span>
  );
}
