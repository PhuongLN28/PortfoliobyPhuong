import { describe, expect, it } from 'vitest';
import { renderMarkdown } from '../src';

describe('renderMarkdown', () => {
  it('collects h2/h3 headings with slug ids', async () => {
    const { headings, html } = await renderMarkdown(
      '# Title\n\n## First part\n\ntext\n\n### Sub part\n',
    );
    expect(headings).toEqual([
      { id: 'first-part', text: 'First part', depth: 2 },
      { id: 'sub-part', text: 'Sub part', depth: 3 },
    ]);
    expect(html).toContain('<h2 id="first-part">');
  });

  it('strips raw HTML and javascript: links', async () => {
    const { html } = await renderMarkdown(
      'hi <script>alert(1)</script> [x](javascript:alert(1)) [ok](https://a.com)',
    );
    expect(html).not.toContain('<script');
    expect(html).not.toContain('javascript:');
    expect(html).toContain('href="https://a.com"');
  });

  it('keeps <u> but drops every other raw tag and event handler', async () => {
    const { html } = await renderMarkdown(
      'a <u>under</u> b <iframe src="https://evil.com"></iframe> <img src="x" onerror="alert(1)"> <style>body{}</style>',
    );
    expect(html).toContain('<u>under</u>');
    expect(html).not.toContain('<iframe');
    expect(html).not.toContain('onerror');
    expect(html).not.toContain('<style');
  });

  it('opens external links safely', async () => {
    const { html } = await renderMarkdown('[a](https://example.com)');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it('highlights code with Shiki and wraps it with a language header and copy button', async () => {
    const { html } = await renderMarkdown('```python\nfor x in y:\n    print(x)\n```');
    expect(html).toContain('class="code-block"');
    expect(html).toContain('<span>python</span>');
    expect(html).toContain('class="code-copy"');
    expect(html).toContain('class="shiki phuong-dark"');
    expect(html).toContain('color:#C4B5FD'); // keyword màu theo Figma
  });

  it('falls back to plain text for unknown languages', async () => {
    const { html } = await renderMarkdown('```nope\nhello\n```');
    expect(html).toContain('code-block');
    expect(html).toContain('hello');
  });

  it('renders GFM tables and lists', async () => {
    const { html } = await renderMarkdown('| a | b |\n|---|---|\n| 1 | 2 |\n\n- x\n- y');
    expect(html).toContain('<table>');
    expect(html).toContain('<ul>');
  });
});
