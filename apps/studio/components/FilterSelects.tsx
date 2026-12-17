'use client';

import { categoryKeys, categoryMeta } from '@phuong/ui';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

const selectClass =
  'appearance-none rounded-lg border border-border bg-surface py-2 pl-3 pr-8 font-sans text-[13px] font-medium text-text outline-none focus:border-accent';

const SORTS = [
  ['updated_desc', 'Last updated'],
  ['created_desc', 'Newest'],
  ['title_asc', 'Title A–Z'],
  ['views_desc', 'Most viewed'],
] as const;

/** Category + Sort: đổi là cập nhật URL (về trang 1). */
export function FilterSelects({ category, sort }: { category: string; sort: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  function set(key: string, value: string) {
    const params = new URLSearchParams(sp.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete('page');
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  return (
    <div className="flex flex-wrap gap-[10px]">
      <label className="relative">
        <span className="sr-only">Category</span>
        <select
          value={category}
          onChange={(e) => set('category', e.target.value)}
          className={selectClass}
        >
          <option value="">Category: All</option>
          {categoryKeys.map((k) => (
            <option key={k} value={k}>
              Category: {categoryMeta[k].label}
            </option>
          ))}
        </select>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px]"
        >
          ▾
        </span>
      </label>
      <label className="relative">
        <span className="sr-only">Sort</span>
        <select
          value={sort}
          onChange={(e) => set('sort', e.target.value === 'updated_desc' ? '' : e.target.value)}
          className={selectClass}
        >
          {SORTS.map(([v, l]) => (
            <option key={v} value={v}>
              Sort: {l}
            </option>
          ))}
        </select>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px]"
        >
          ▾
        </span>
      </label>
    </div>
  );
}
