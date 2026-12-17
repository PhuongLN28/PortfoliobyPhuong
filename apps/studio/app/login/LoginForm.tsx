'use client';

import { Button, Checkbox, Input } from '@phuong/ui';
import { useActionState, useState } from 'react';
import { githubAction, loginAction, type LoginState } from './actions';

export function LoginForm({
  githubEnabled,
  urlError,
}: {
  githubEnabled: boolean;
  urlError: boolean;
}) {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, undefined);
  const [show, setShow] = useState(false);
  const [forgot, setForgot] = useState(false);
  const error =
    state?.error ?? (urlError ? 'Sign-in failed. Check your details and try again.' : undefined);

  return (
    <div className="flex w-full max-w-[400px] flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-[34px] font-bold leading-[43px] tracking-[-0.02em] text-text">
          Sign in to Studio
        </h1>
        <p className="font-sans text-[15px] text-muted">
          Only the site owner can access this area.
        </p>
      </div>

      <form action={action} className="flex flex-col gap-5">
        <Input
          name="email"
          type="email"
          label="Email"
          placeholder="you@phuong.ai"
          autoComplete="username"
          required
          autoFocus
        />
        <Input
          name="password"
          type={show ? 'text' : 'password'}
          label="Password"
          autoComplete="current-password"
          required
          labelRight={
            <button
              type="button"
              onClick={() => setForgot((v) => !v)}
              aria-expanded={forgot}
              className="font-sans text-[13px] font-medium text-accent hover:underline"
            >
              Forgot?
            </button>
          }
          rightSlot={
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              aria-pressed={show}
              className="font-sans text-[13px] font-medium text-muted hover:text-text"
            >
              {show ? 'Hide' : 'Show'}
            </button>
          }
        />
        {forgot && (
          <p className="rounded-input bg-surface2 px-[14px] py-3 font-sans text-[13px] leading-[150%] text-muted">
            There’s no reset email. The owner resets the password by generating a new hash with{' '}
            <code className="font-mono text-[12px]">pnpm --filter studio hash-password</code> and
            updating <code className="font-mono text-[12px]">OWNER_PASSWORD_HASH</code> (see the
            README).
          </p>
        )}
        <Checkbox name="remember" label="Remember this device for 30 days" defaultChecked />
        {error && (
          <p
            role="alert"
            className="rounded-input border border-danger/30 bg-danger/5 px-[14px] py-3 font-sans text-[13px] text-danger"
          >
            {error}
          </p>
        )}
        <Button type="submit" shape="rounded" size="form" className="w-full" disabled={pending}>
          {pending ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      {githubEnabled && (
        <>
          <div className="flex items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-border" />
            <span className="font-sans text-[13px] text-muted">or</span>
            <span className="h-px flex-1 bg-border" />
          </div>
          <form action={githubAction}>
            <Button
              type="submit"
              variant="secondary"
              shape="rounded"
              size="form"
              className="w-full"
            >
              Continue with GitHub
            </Button>
          </form>
        </>
      )}

      <div className="flex gap-[10px] rounded-input bg-surface2 px-[14px] py-3">
        <svg
          width="14"
          height="14"
          viewBox="0 0 14 14"
          fill="none"
          stroke="#5B6472"
          strokeWidth="1.4"
          className="mt-[3px] shrink-0"
          aria-hidden="true"
        >
          <rect x="2.5" y="6" width="9" height="6.5" rx="1.5" />
          <path d="M4.5 6V4.5a2.5 2.5 0 015 0V6" />
        </svg>
        <p className="font-sans text-[13px] leading-[150%] text-muted">
          Protected by Cloudflare Access. Sign-ins from new devices need email verification.
        </p>
      </div>
    </div>
  );
}
