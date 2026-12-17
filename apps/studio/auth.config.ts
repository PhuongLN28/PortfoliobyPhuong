import type { NextAuthConfig } from 'next-auth';

/** Phần cấu hình an toàn cho Edge (middleware). Provider thật nằm ở auth.ts. */
export const authConfig = {
  pages: { signIn: '/login', error: '/login' },
  session: { strategy: 'jwt', maxAge: 30 * 24 * 60 * 60 },
  trustHost: true,
  providers: [],
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const path = nextUrl.pathname;
      if (path === '/login' || path.startsWith('/api/auth')) return true;
      if (auth?.user) return true;
      if (path.startsWith('/api/'))
        return Response.json({ error: 'Unauthorized' }, { status: 401 });
      return false; // chuyển về /login
    },
  },
} satisfies NextAuthConfig;
