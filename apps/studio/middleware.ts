import NextAuth from 'next-auth';
import { authConfig } from './auth.config';

// Chặn MỌI route (trang và /api) khi chưa đăng nhập, trừ /login và /api/auth/*.
export default NextAuth(authConfig).auth;

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg).*)'],
};
