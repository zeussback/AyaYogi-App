import { ERROR_CODES } from '@ayayogi/shared';
import { AppError } from '../errors.js';

export class JoinCodeRateLimiter {
  private readonly failures = new Map<string, number[]>();

  constructor(
    private readonly maxAttempts: number,
    private readonly windowMs: number,
  ) {}

  private prune(key: string, now: number): number[] {
    const timestamps = this.failures.get(key);
    if (!timestamps) {
      return [];
    }
    const cutoff = now - this.windowMs;
    const active = timestamps.filter((ts) => ts > cutoff);
    if (active.length === 0) {
      this.failures.delete(key);
    } else {
      this.failures.set(key, active);
    }
    return active;
  }

  assertAllowed(key: string): void {
    const active = this.prune(key, Date.now());
    if (active.length >= this.maxAttempts) {
      throw new AppError(
        429,
        ERROR_CODES.TOO_MANY_ATTEMPTS,
        'Çok fazla hatalı masa kodu denemesi. Lütfen bir dakika sonra tekrar deneyin.',
      );
    }
  }

  recordFailure(key: string): void {
    const now = Date.now();
    const active = this.prune(key, now);
    active.push(now);
    this.failures.set(key, active);
  }

  reset(key: string): void {
    this.failures.delete(key);
  }
}
