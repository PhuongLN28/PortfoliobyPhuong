'use client';

import { signOut } from 'next-auth/react';

/** Avatar "LP": bấm để đăng xuất (POST kèm CSRF token qua next-auth/react, không dùng link GET). */
export function SignOutButton() {
  return (
    <button
      type="button"
      title="Sign out"
      // Tên truy cập phải chứa chữ nhìn thấy ("LP") ở ngoài ngoặc — WCAG 2.5.3.
      aria-label="LP, sign out"
      onClick={() => void signOut({ callbackUrl: '/login' })}
      className="inline-flex size-[34px] items-center justify-center rounded-full bg-text font-sans text-[12px] font-semibold text-white hover:bg-[#1e293b]"
    >
      LP
    </button>
  );
}
