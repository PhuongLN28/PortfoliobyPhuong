import { pageWindow } from '@phuong/ui';
import { describe, expect, it } from 'vitest';
import { navLinks } from '@/content/profile';
import { formatLongDate, formatMonthYear } from '@/lib/format';

describe('format', () => {
  it('formats dates in UTC', () => {
    expect(formatMonthYear('2026-12-14T09:00:00Z')).toBe('Dec 2026');
    expect(formatLongDate('2026-12-14T09:00:00Z')).toBe('December 14, 2026');
    expect(formatMonthYear(null)).toBe('');
  });
});

describe('navLinks', () => {
  it('keeps anchors on the home page', () => {
    expect(navLinks(true).find((l) => l.label === 'About')?.href).toBe('#about');
  });
  it('points anchors back to home from other pages, leaving /blog alone', () => {
    const links = navLinks(false);
    expect(links.find((l) => l.label === 'About')?.href).toBe('/#about');
    expect(links.find((l) => l.label === 'Blogs')?.href).toBe('/blog');
  });
});

describe('pageWindow', () => {
  it('lists every page when there are few', () => {
    expect(pageWindow(1, 3)).toEqual([1, 2, 3]);
  });
  it('collapses long ranges with ellipses', () => {
    expect(pageWindow(1, 20)).toEqual([1, 2, '…', 20]);
    expect(pageWindow(10, 20)).toEqual([1, '…', 9, 10, 11, '…', 20]);
    expect(pageWindow(20, 20)).toEqual([1, '…', 19, 20]);
  });
});
