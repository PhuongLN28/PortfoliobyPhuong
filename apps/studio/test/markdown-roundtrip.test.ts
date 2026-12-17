// @vitest-environment jsdom
import { Editor } from '@tiptap/core';
import { afterEach, describe, expect, it } from 'vitest';
import { createExtensions, getMarkdown } from '@/lib/editor/extensions';
import { createSlashBridge } from '@/lib/editor/slash';

const editors: Editor[] = [];
function make(content: string): Editor {
  const editor = new Editor({
    element: document.createElement('div'),
    extensions: createExtensions(createSlashBridge()),
    content,
  });
  editors.push(editor);
  return editor;
}
afterEach(() => editors.splice(0).forEach((e) => e.destroy()));

const SAMPLE = [
  '# Big title',
  '',
  'Paragraph with **bold**, *italic*, <u>underline</u>, `code` and a [link](https://example.com/docs).',
  '',
  '## Section',
  '',
  '- one',
  '- two',
  '',
  '1. first',
  '2. second',
  '',
  '> a quote',
  '',
  '---',
  '',
  '```python',
  'print("hi")',
  '```',
  '',
  '![diagram](https://cdn.example.com/a.png)',
].join('\n');

describe('Markdown ↔ Tiptap', () => {
  it('giữ nguyên các khối chính khi nạp rồi lưu lại', () => {
    const md = getMarkdown(make(SAMPLE));
    for (const line of [
      '# Big title',
      '**bold**',
      '*italic*',
      '<u>underline</u>',
      '`code`',
      '[link](https://example.com/docs)',
      '## Section',
      '- one',
      '- two',
      '1. first',
      '2. second',
      '> a quote',
      '---',
      '```python\nprint("hi")\n```',
      '![diagram](https://cdn.example.com/a.png)',
    ]) {
      expect(md, line).toContain(line);
    }
  });

  it('ổn định: lưu → nạp lại → lưu cho ra đúng cùng một Markdown', () => {
    const once = getMarkdown(make(SAMPLE));
    expect(getMarkdown(make(once))).toBe(once);
  });

  it('không nạp HTML nguy hiểm thành markdown thực thi được', () => {
    const md = getMarkdown(
      make('Hello <script>alert(1)</script> <img src=x onerror=alert(1)> world'),
    );
    // Editor không có schema cho <script>/<img onerror>; nội dung còn lại được giữ, thẻ nguy hiểm không sống sót nguyên vẹn.
    expect(md).not.toContain('<script>');
    expect(md).not.toContain('onerror');
  });

  // Hồi quy: tiptap-markdown 0.9.0 + prosemirror-markdown >= 1.14 làm mất ký hiệu mở ở heading/blockquote.
  describe('tổ hợp mark trong heading, blockquote và đoạn văn', () => {
    const wrap = {
      p: (t: string) => `<p>${t}</p>`,
      h2: (t: string) => `<h2>${t}</h2>`,
      quote: (t: string) => `<blockquote><p>${t}</p></blockquote>`,
    };
    const prefix = { p: '', h2: '## ', quote: '> ' };
    const marks = {
      bold: (e: Editor) => e.commands.toggleBold(),
      italic: (e: Editor) => e.commands.toggleItalic(),
      underline: (e: Editor) => e.commands.toggleUnderline(),
      link: (e: Editor) => e.commands.setLink({ href: 'https://example.com/docs' }),
    };
    const expected: Record<string, string> = {
      bold: '**words**',
      italic: '*words*',
      underline: '<u>words</u>',
      'bold+link': '[**words**](https://example.com/docs)',
      'italic+link': '[*words*](https://example.com/docs)',
      'bold+underline': '**<u>words</u>**',
      'bold+underline+link': '[**<u>words</u>**](https://example.com/docs)',
    };

    for (const block of ['p', 'h2', 'quote'] as const) {
      for (const [combo, out] of Object.entries(expected)) {
        it(`${block}: ${combo}`, () => {
          const editor = make(wrap[block]('words'));
          editor.commands.selectAll();
          for (const m of combo.split('+')) marks[m as keyof typeof marks](editor);
          expect(getMarkdown(editor).trim()).toBe(`${prefix[block]}${out}`);
        });
      }
    }
  });
});
