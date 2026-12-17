'use server';

import { AuthError } from 'next-auth';
import { signIn } from '@/auth';

export type LoginState = { error?: string } | undefined;

const GENERIC = 'Sign-in failed. Check your details and try again.';

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  try {
    await signIn('credentials', {
      email: formData.get('email'),
      password: formData.get('password'),
      remember: formData.get('remember') ?? '',
      redirectTo: '/posts',
    });
  } catch (e) {
    if (e instanceof AuthError) {
      if ((e as AuthError & { code?: string }).code === 'rate_limited') {
        return { error: 'Too many attempts. Please wait a few minutes and try again.' };
      }
      return { error: GENERIC }; // Cố ý chung chung: không tiết lộ email hay mật khẩu sai.
    }
    throw e; // NEXT_REDIRECT khi đăng nhập thành công
  }
}

export async function githubAction() {
  await signIn('github', { redirectTo: '/posts' });
}
