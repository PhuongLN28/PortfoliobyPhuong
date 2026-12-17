import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { LoginForm } from './LoginForm';

export const metadata = { title: 'Sign in' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (await auth()) redirect('/posts');
  const { error } = await searchParams;

  return (
    <div className="flex min-h-screen">
      {/* Brand panel */}
      <aside className="relative hidden w-[680px] shrink-0 flex-col justify-between overflow-hidden bg-text px-16 py-12 lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-[60px] left-[300px] size-[520px] rounded-full bg-accent-bright/[0.22] blur-[90px]"
        />
        <div className="relative flex items-center gap-3">
          <span className="font-mono text-[18px] font-medium text-white">
            phuong<span className="text-accent-bright">.ai</span>
          </span>
          <span className="rounded-md bg-accent-bright px-2 py-[3px] font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.08em] text-text">
            Studio
          </span>
        </div>

        <div className="relative flex max-w-[552px] flex-col gap-6">
          <h2 className="font-display text-[56px] font-bold leading-[108%] tracking-[-0.03em] text-white">
            Write. Ship.
            <br />
            Share what you learn.
          </h2>
          <p className="font-sans text-[18px] leading-[165%] text-on-dark-muted">
            Your private space to draft, edit and publish posts to phuong.ai/blog.
          </p>
          <div className="mt-2 flex w-[400px] flex-col gap-[10px] rounded-link bg-surface px-[22px] py-5 shadow-[0_20px_40px_rgba(0,0,0,0.25)]">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-violet">
                LLM · Draft
              </span>
              <span className="rounded-chip bg-[#E0F7F2] px-2 py-[3px] font-sans text-[11px] font-semibold text-accent">
                ✓ Auto-saved
              </span>
            </div>
            <p className="font-display text-[18px] font-bold leading-[125%] text-text">
              Extracting tables from tender documents with LLMs
            </p>
            <p className="font-mono text-[11px] text-muted">1,240 words · 6 min read</p>
          </div>
        </div>

        <p className="relative font-mono text-[13px] text-on-dark-muted">studio.phuong.ai</p>
      </aside>

      {/* Form */}
      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <LoginForm
          githubEnabled={Boolean(process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET)}
          urlError={Boolean(error)}
        />
      </main>
    </div>
  );
}
