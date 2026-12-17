import {
  DotLottieReact,
  DotLottieWorkerReact,
  setWasmUrl,
  type DotLottie,
  type DotLottieWorker,
  type Layout,
  type RenderConfig,
} from '@lottiefiles/dotlottie-react';
import wasmUrl from '@lottiefiles/dotlottie-web/dotlottie-player.wasm?url';
import { useEffect, useState } from 'react';

setWasmUrl(wasmUrl);

const SUPPORTS_OFFSCREEN_WORKER =
  typeof window !== 'undefined' &&
  typeof Worker !== 'undefined' &&
  typeof OffscreenCanvas !== 'undefined' &&
  typeof HTMLCanvasElement !== 'undefined' &&
  typeof HTMLCanvasElement.prototype.transferControlToOffscreen === 'function';

const LOTTIE_LAYOUT: Layout = { fit: 'contain', align: [0.5, 0.5] };

const LOTTIE_RENDER_CONFIG: RenderConfig = {
  autoResize: false,
  freezeOnOffscreen: true,
  devicePixelRatio:
    typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1,
};

export interface LottiePlayerProps {
  src: string;
  loop: boolean;
  autoplay: boolean;
  speed: number;
  reducedMotion: boolean;
  targetReducedFrame: 'start' | 'end';
}

export default function LottiePlayer({
  src,
  loop,
  autoplay,
  speed,
  reducedMotion,
  targetReducedFrame,
}: LottiePlayerProps) {
  const [player, setPlayer] = useState<DotLottie | DotLottieWorker | null>(null);

  useEffect(() => {
    if (!player) {
      return;
    }

    const applyReducedMotionState = () => {
      void player.pause();
      if (targetReducedFrame === 'end' && player.totalFrames > 0) {
        void player.setFrame(Math.max(0, player.totalFrames - 1));
      }
    };

    if (reducedMotion) {
      if (player.isLoaded) {
        applyReducedMotionState();
      } else {
        void player.pause();
      }

      const handleLoad = () => {
        applyReducedMotionState();
      };
      player.addEventListener('load', handleLoad);
      return () => {
        player.removeEventListener('load', handleLoad);
      };
    }

    if (autoplay && player.isLoaded && !player.isPlaying) {
      void player.play();
    }
  }, [player, reducedMotion, autoplay, targetReducedFrame]);

  if (SUPPORTS_OFFSCREEN_WORKER) {
    return (
      <DotLottieWorkerReact
        src={src}
        workerId="ayayogi-lottie"
        autoplay={autoplay && !reducedMotion}
        loop={loop && !reducedMotion}
        speed={speed}
        layout={LOTTIE_LAYOUT}
        renderConfig={LOTTIE_RENDER_CONFIG}
        dotLottieRefCallback={setPlayer}
        style={{ width: '100%', height: '100%' }}
      />
    );
  }

  return (
    <DotLottieReact
      src={src}
      autoplay={autoplay && !reducedMotion}
      loop={loop && !reducedMotion}
      speed={speed}
      layout={LOTTIE_LAYOUT}
      renderConfig={LOTTIE_RENDER_CONFIG}
      dotLottieRefCallback={setPlayer}
      style={{ width: '100%', height: '100%' }}
    />
  );
}
