/**
 * Giới hạn đăng nhập sai theo khoá (IP): tối đa `max` lần sai trong `windowMs`.
 * Lưu trong bộ nhớ của tiến trình, nên mỗi instance đếm riêng. Lớp bảo vệ chính vẫn là
 * Cloudflare Access đặt trước Studio; đây là lớp phụ.
 */
export class RateLimiter {
  private failures = new Map<string, number[]>();

  constructor(
    private readonly max: number,
    private readonly windowMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  private recent(key: string): number[] {
    const cutoff = this.now() - this.windowMs;
    const list = (this.failures.get(key) ?? []).filter((t) => t > cutoff);
    if (list.length) this.failures.set(key, list);
    else this.failures.delete(key);
    return list;
  }

  isBlocked(key: string): boolean {
    return this.recent(key).length >= this.max;
  }

  /** Số giây phải chờ trước khi thử lại (0 nếu không bị chặn). */
  retryAfterSeconds(key: string): number {
    const list = this.recent(key);
    if (list.length < this.max) return 0;
    const oldestCounted = list[list.length - this.max]!;
    return Math.max(1, Math.ceil((oldestCounted + this.windowMs - this.now()) / 1000));
  }

  fail(key: string): void {
    const list = this.recent(key);
    list.push(this.now());
    this.failures.set(key, list);
  }

  reset(key: string): void {
    this.failures.delete(key);
  }
}
