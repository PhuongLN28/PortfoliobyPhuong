import { describe, expect, it } from 'vitest';
import { isAllowedEmail, parseAllowedEmails } from '@/lib/allowed';
import { isSameOrigin } from '@/lib/origin';
import { RateLimiter } from '@/lib/rate-limit';
import { DAY, isSessionExpired } from '@/lib/session';

describe('ALLOWED_EMAILS', () => {
  it('chuẩn hoá chữ hoa/thường và khoảng trắng', () => {
    expect(parseAllowedEmails(' Owner@Phuong.AI , ,second@x.io ')).toEqual([
      'owner@phuong.ai',
      'second@x.io',
    ]);
  });
  it('chỉ email trong danh sách được vào', () => {
    expect(isAllowedEmail('OWNER@phuong.ai', 'owner@phuong.ai')).toBe(true);
    expect(isAllowedEmail('stranger@evil.com', 'owner@phuong.ai')).toBe(false);
  });
  it('danh sách rỗng hoặc thiếu email thì không ai được vào (fail-closed)', () => {
    expect(isAllowedEmail('owner@phuong.ai', '')).toBe(false);
    expect(isAllowedEmail('owner@phuong.ai', undefined)).toBe(false);
    expect(isAllowedEmail(null, 'owner@phuong.ai')).toBe(false);
    expect(isAllowedEmail('', 'owner@phuong.ai')).toBe(false);
  });
  it('không khớp một phần (owner@phuong.ai.evil.com, xowner@phuong.ai)', () => {
    expect(isAllowedEmail('owner@phuong.ai.evil.com', 'owner@phuong.ai')).toBe(false);
    expect(isAllowedEmail('xowner@phuong.ai', 'owner@phuong.ai')).toBe(false);
  });
});

describe('RateLimiter', () => {
  it('chặn sau đủ số lần sai trong cửa sổ, báo số giây chờ', () => {
    let t = 1_000_000;
    const rl = new RateLimiter(3, 60_000, () => t);
    for (let i = 0; i < 3; i++) {
      expect(rl.isBlocked('ip')).toBe(false);
      rl.fail('ip');
      t += 1_000;
    }
    expect(rl.isBlocked('ip')).toBe(true);
    expect(rl.retryAfterSeconds('ip')).toBe(57);
  });
  it('hết cửa sổ thì được thử lại', () => {
    let t = 0;
    const rl = new RateLimiter(2, 10_000, () => t);
    rl.fail('ip');
    rl.fail('ip');
    expect(rl.isBlocked('ip')).toBe(true);
    t = 10_001;
    expect(rl.isBlocked('ip')).toBe(false);
    expect(rl.retryAfterSeconds('ip')).toBe(0);
  });
  it('đếm riêng từng khoá và reset được', () => {
    const rl = new RateLimiter(1, 10_000, () => 0);
    rl.fail('a');
    expect(rl.isBlocked('a')).toBe(true);
    expect(rl.isBlocked('b')).toBe(false);
    rl.reset('a');
    expect(rl.isBlocked('a')).toBe(false);
  });
});

describe('isSessionExpired', () => {
  it('"Remember this device" thì không hết hạn theo ngày (Auth.js tự giới hạn 30 ngày)', () => {
    expect(isSessionExpired({ remember: true, signedAt: 0 }, 100 * DAY)).toBe(false);
  });
  it('không remember: sống 1 ngày', () => {
    expect(isSessionExpired({ remember: false, signedAt: 1000 }, 1000 + DAY)).toBe(false);
    expect(isSessionExpired({ remember: false, signedAt: 1000 }, 1000 + DAY + 1)).toBe(true);
  });
  it('thiếu signedAt thì coi là hết hạn', () => {
    expect(isSessionExpired({}, 5)).toBe(true);
  });
});

describe('isSameOrigin', () => {
  const req = (headers: Record<string, string>) =>
    new Request('http://studio.test/api/posts', { method: 'POST', headers });
  it('cùng origin thì cho qua', () => {
    expect(
      isSameOrigin(req({ origin: 'https://studio.phuong.ai', host: 'studio.phuong.ai' })),
    ).toBe(true);
  });
  it('khác origin, thiếu origin hoặc origin hỏng thì chặn', () => {
    expect(isSameOrigin(req({ origin: 'https://evil.com', host: 'studio.phuong.ai' }))).toBe(false);
    expect(isSameOrigin(req({ host: 'studio.phuong.ai' }))).toBe(false);
    expect(isSameOrigin(req({ origin: 'not a url', host: 'studio.phuong.ai' }))).toBe(false);
  });
  it('tin x-forwarded-host khi đứng sau proxy', () => {
    expect(
      isSameOrigin(
        req({
          origin: 'https://studio.phuong.ai',
          host: 'internal:3001',
          'x-forwarded-host': 'studio.phuong.ai',
        }),
      ),
    ).toBe(true);
  });
});
