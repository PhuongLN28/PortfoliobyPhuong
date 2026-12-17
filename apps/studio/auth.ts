import bcrypt from 'bcryptjs';
import NextAuth, { CredentialsSignin } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import GitHub from 'next-auth/providers/github';
import { authConfig } from './auth.config';
import { isAllowedEmail } from './lib/allowed';
import { RateLimiter } from './lib/rate-limit';
import { isSessionExpired } from './lib/session';

declare module 'next-auth' {
  interface User {
    remember?: boolean;
  }
}
declare module '@auth/core/jwt' {
  interface JWT {
    remember?: boolean;
    signedAt?: number;
  }
}

class RateLimited extends CredentialsSignin {
  code = 'rate_limited';
}

// 5 lần sai / 15 phút / IP.
const limiter = new RateLimiter(5, 15 * 60 * 1000);

// Hash thật nhưng không khớp mật khẩu nào: khi chưa cấu hình vẫn tốn thời gian bcrypt như bình thường,
// tránh lộ thông tin qua thời gian phản hồi.
const DUMMY_HASH = bcrypt.hashSync('not-the-password', 12);

function clientIp(request: Request | undefined): string {
  const fwd = request?.headers.get('x-forwarded-for');
  return fwd?.split(',')[0]?.trim() || request?.headers.get('x-real-ip') || 'unknown';
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    GitHub,
    Credentials({
      credentials: { email: {}, password: {}, remember: {} },
      async authorize(credentials, request) {
        const ip = clientIp(request);
        if (limiter.isBlocked(ip)) throw new RateLimited();

        const email = String(credentials?.email ?? '')
          .trim()
          .toLowerCase();
        const password = String(credentials?.password ?? '');
        const hash = process.env.OWNER_PASSWORD_HASH?.trim();
        const passwordOk = await bcrypt.compare(password, hash || DUMMY_HASH);

        if (!hash || !passwordOk || !isAllowedEmail(email)) {
          limiter.fail(ip);
          return null; // lỗi chung: không cho biết email hay mật khẩu sai
        }
        limiter.reset(ip);
        return { id: email, email, name: 'Owner', remember: credentials?.remember === 'on' };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user, account }) {
      // GitHub: chỉ email trong ALLOWED_EMAILS. Bị từ chối thì Auth.js chuyển về /login?error=AccessDenied.
      if (account?.provider === 'github') return isAllowedEmail(user.email);
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.remember = Boolean(user.remember);
        token.signedAt = Math.floor(Date.now() / 1000);
      }
      if (isSessionExpired(token, Math.floor(Date.now() / 1000))) return null;
      return token;
    },
  },
});
