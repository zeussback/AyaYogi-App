export function formatTimeTR(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '--:--';
  }
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function getElapsedMinutes(iso: string, nowMs = Date.now()): number {
  const openedMs = new Date(iso).getTime();
  if (Number.isNaN(openedMs)) {
    return 0;
  }
  return Math.max(0, Math.floor((nowMs - openedMs) / 60_000));
}

export function formatElapsedTR(iso: string, nowMs = Date.now()): string {
  const openedMs = new Date(iso).getTime();
  if (Number.isNaN(openedMs)) {
    return 'Yeni';
  }

  const diffMin = getElapsedMinutes(iso, nowMs);
  if (diffMin < 1) {
    return 'Az önce';
  }
  if (diffMin < 60) {
    return `${diffMin} dk`;
  }
  const hours = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  return mins > 0 ? `${hours} sa ${mins} dk` : `${hours} sa`;
}

export function formatElapsedAgoTR(iso: string, nowMs = Date.now()): string {
  const openedMs = new Date(iso).getTime();
  if (Number.isNaN(openedMs)) {
    return 'Az önce';
  }

  const diffMin = getElapsedMinutes(iso, nowMs);
  if (diffMin < 1) {
    return 'Az önce';
  }
  if (diffMin < 60) {
    return `${diffMin} dk önce`;
  }
  const hours = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  return mins > 0 ? `${hours} sa ${mins} dk önce` : `${hours} sa önce`;
}

export function playOrderChime(): void {
  try {
    const AudioCtx = window.AudioContext;
    if (!AudioCtx) {
      return;
    }
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [659.25, 880]; // E5 -> A5 gentle chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);

      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.22);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.24);
    });

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 600);
  } catch {
    // Ignore audio context errors when browser blocks autoplay
  }
}
