import {
  BlogCard,
  Button,
  Chip,
  ExperienceItem,
  FeaturedPost,
  LinkCard,
  Pagination,
  PostRow,
  ProjectCard,
  SectionHeader,
  StatCard,
  StatusPill,
  TerminalCard,
  categoryKeys,
  categoryMeta,
  colors,
} from '@phuong/ui';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SiteFooter, SiteNav } from '@/components/SiteChrome';
import { Controls } from './Controls';

export const metadata: Metadata = {
  title: 'UI kit (dev)',
  robots: { index: false, follow: false },
};

/**
 * Trang xem mọi component của `@phuong/ui` để đối chiếu với Figma (PLAN Phase 2).
 * Chỉ tồn tại khi chạy dev: bản production trả 404. URL: /_ui (thư mục `%5Fui` vì Next coi `_x` là thư mục riêng tư).
 */
export default function UiKitPage() {
  if (process.env.NODE_ENV === 'production') notFound();

  return (
    <>
      <SiteNav currentPath="/blog" />
      <main className="mx-auto flex max-w-page flex-col gap-16 px-10 py-12">
        <header className="flex flex-col gap-2">
          <p className="font-mono text-eyebrow uppercase text-accent">Dev only</p>
          <h1 className="font-display text-h2 text-text">@phuong/ui</h1>
          <p className="font-sans text-body text-muted">
            Mọi component dùng chung của web và Studio.
          </p>
        </header>

        <Block title="Colors">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {Object.entries(colors)
              .filter(([, v]) => typeof v === 'string')
              .map(([name, value]) => (
                <div key={name} className="flex flex-col gap-1">
                  <span
                    className="h-12 rounded-lg border border-border"
                    style={{ backgroundColor: value as string }}
                  />
                  <span className="font-mono text-mono-xs text-text">{name}</span>
                  <span className="font-mono text-mono-xs text-muted">{value as string}</span>
                </div>
              ))}
          </div>
        </Block>

        <Block title="Chip">
          <div className="flex flex-wrap gap-3">
            <Chip active>All</Chip>
            {categoryKeys.map((k) => (
              <Chip key={k}>{categoryMeta[k].label}</Chip>
            ))}
          </div>
        </Block>

        <Block title="Button (variant × shape)">
          <div className="flex flex-wrap items-center gap-4">
            <Button>Primary pill</Button>
            <Button variant="outline">Outline pill</Button>
            <Button variant="secondary">Secondary pill</Button>
            <Button shape="rounded">Primary rounded</Button>
            <Button variant="outline" shape="rounded">
              Outline rounded
            </Button>
            <Button variant="secondary" shape="rounded" size="sm">
              Small
            </Button>
            <Button href="#">As link</Button>
          </div>
        </Block>

        <Block title="StatusPill">
          <div className="flex gap-3">
            <StatusPill status="draft" />
            <StatusPill status="published" />
            <StatusPill status="scheduled" />
            <StatusPill status="draft" dot={false} />
          </div>
        </Block>

        <Block title="SectionHeader · StatCard">
          <SectionHeader eyebrow="Experience" title="Where I've built things" />
          <div className="mt-6 grid max-w-[900px] grid-cols-2 gap-4 md:grid-cols-4">
            <StatCard value="2+" label="years building AI products" />
            <StatCard value="10+" label="AI projects delivered" />
            <StatCard value="3" label="companies" />
            <StatCard value="2–3" label="person teams led" />
          </div>
        </Block>

        <Block title="ExperienceItem · ProjectCard">
          <div className="max-w-[900px]">
            <ExperienceItem
              period="03/2026 — Now"
              company="CTPL Technology"
              role="AI Engineer"
              body="Sample body copy that wraps onto a second line to check the line-height and wrapping."
              stack={['Python', 'FastAPI', 'RAG']}
            />
          </div>
          <div className="mt-6 grid max-w-[900px] gap-4 md:grid-cols-2">
            <ProjectCard
              category="LLM"
              no="01"
              title="Bid Document Intelligence"
              description="Sample description for the card."
              stack={['LLM', 'OCR']}
            />
            <ProjectCard
              category="CV"
              no="02"
              title="Vision on AI Boxes"
              description="Another sample description."
              stack={['YOLO', 'DeepStream']}
            />
          </div>
        </Block>

        <Block title="TerminalCard · LinkCard">
          <div className="grid max-w-[900px] gap-6 md:grid-cols-2">
            <TerminalCard
              filename="profile.py"
              lines={[
                [{ kind: 'comment', text: '# sample' }],
                [
                  { kind: 'key', text: 'role' },
                  { kind: 'plain', text: ' = ' },
                  { kind: 'string', text: '"AI Engineer"' },
                  { kind: 'cursor', text: '▍' },
                ],
              ]}
            />
            <div className="flex flex-col gap-3">
              <LinkCard label="GitHub" handle="github.com/PhuongLN28" href="#" />
              <LinkCard label="LinkedIn" handle="linkedin.com/in/phuong-ly-b9b62519b" href="#" />
            </div>
          </div>
        </Block>

        <Block title="BlogCard (mỗi category) · FeaturedPost">
          <div className="grid gap-6 md:grid-cols-3">
            {categoryKeys.map((k) => (
              <BlogCard
                key={k}
                href="#"
                category={k}
                readMinutes={6}
                title={`A ${categoryMeta[k].label} post title that may wrap`}
                excerpt="Short excerpt shown on the card, two or three lines of text."
                dateLabel="Dec 2026"
              />
            ))}
          </div>
          <div className="mt-8">
            <FeaturedPost
              href="#"
              category="llm"
              tags={['LLM', 'Document AI']}
              readMinutes={12}
              title="Extracting tables from tender documents with LLMs"
              excerpt="Hundreds of pages of scanned bids, merged cells everywhere."
              dateLabel="Dec 2026"
              authorName="Ly Nhat Phuong"
              authorInitials="LP"
            />
          </div>
        </Block>

        <Block title="PostRow (Studio) · Pagination">
          <div className="max-w-[1100px] overflow-hidden rounded-card border border-border">
            <PostRow
              category="llm"
              title="Extracting tables from tender documents"
              slug="tables-from-tender-docs-llm"
              status="published"
              updatedLabel="Dec 14, 2026"
              views="1,284"
              href="#"
              actions={<span>⋯</span>}
            />
            <PostRow
              category="edge"
              title="DeepStream on Jetson: a field guide"
              slug="deepstream-jetson-guide"
              status="draft"
              updatedLabel="Dec 12, 2026"
              views="—"
              href="#"
              actions={<span>⋯</span>}
            />
            <PostRow
              category="cv"
              title="Scheduled example"
              slug="scheduled-example"
              status="scheduled"
              updatedLabel="Dec 10, 2026"
              views="—"
              href="#"
              actions={<span>⋯</span>}
            />
          </div>
          <div className="mt-6">
            <Pagination current={4} total={9} hrefFor={(p) => `#page-${p}`} />
          </div>
        </Block>

        <Block title="Input · Select · Textarea · Toggle · Checkbox">
          <Controls />
        </Block>
      </main>
      <SiteFooter />
    </>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-5 border-t border-border pt-8">
      <h2 className="font-mono text-eyebrow uppercase tracking-[0.08em] text-muted">{title}</h2>
      {children}
    </section>
  );
}
