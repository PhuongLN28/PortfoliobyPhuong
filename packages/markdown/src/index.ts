import rehypeShiki from '@shikijs/rehype';
import type { Element, Root } from 'hast';
import { toString as hastToString } from 'hast-util-to-string';
import rehypeExternalLinks from 'rehype-external-links';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import rehypeSlug from 'rehype-slug';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import type { VFile } from 'vfile';
import { SKIP, visit } from 'unist-util-visit';
import { phuongDark } from './theme';

export type Heading = { id: string; text: string; depth: 2 | 3 };
export type RenderedMarkdown = { html: string; headings: Heading[] };

function collectHeadings() {
  return (tree: Root, file: VFile) => {
    const out: Heading[] = [];
    visit(tree, 'element', (node: Element) => {
      if (
        (node.tagName === 'h2' || node.tagName === 'h3') &&
        typeof node.properties.id === 'string'
      ) {
        out.push({
          id: node.properties.id,
          text: hastToString(node),
          depth: node.tagName === 'h2' ? 2 : 3,
        });
      }
    });
    file.data.headings = out;
  };
}

/** Bọc mỗi code block: dòng tên ngôn ngữ + nút Copy (nút được gắn hành vi ở client). */
function wrapCodeBlocks() {
  return (tree: Root) => {
    visit(tree, 'element', (node: Element, index, parent) => {
      if (node.tagName !== 'pre' || !parent || index === undefined) return;
      const lang = String(
        node.properties['data-language'] ?? node.properties.dataLanguage ?? 'text',
      );
      const wrapper: Element = {
        type: 'element',
        tagName: 'div',
        properties: { className: ['code-block'] },
        children: [
          {
            type: 'element',
            tagName: 'div',
            properties: { className: ['code-block__head'] },
            children: [
              {
                type: 'element',
                tagName: 'span',
                properties: {},
                children: [{ type: 'text', value: lang }],
              },
              {
                type: 'element',
                tagName: 'button',
                properties: { type: 'button', className: ['code-copy'], 'aria-label': 'Copy code' },
                children: [{ type: 'text', value: 'Copy' }],
              },
            ],
          },
          node,
        ],
      };
      parent.children[index] = wrapper;
      return [SKIP, index + 1];
    });
  };
}

// Markdown không có cú pháp gạch chân, nên Editor lưu <u>…</u>. Chỉ cho phép đúng thẻ này;
// mọi HTML thô khác (script, iframe, style…) bị sanitize loại bỏ.
const schema = { ...defaultSchema, tagNames: [...(defaultSchema.tagNames ?? []), 'u'] };

function createProcessor() {
  return unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeSanitize, schema)
    .use(rehypeSlug)
    .use(rehypeExternalLinks, { target: '_blank', rel: ['noopener', 'noreferrer'] })
    .use(collectHeadings)
    .use(rehypeShiki, {
      theme: phuongDark,
      defaultLanguage: 'text',
      fallbackLanguage: 'text',
      transformers: [
        {
          pre(node) {
            node.properties['data-language'] = this.options.lang;
          },
        },
      ],
    })
    .use(wrapCodeBlocks)
    .use(rehypeStringify);
}

// Dựng một lần cho cả process: khởi tạo Shiki (nạp theme, grammar) khá tốn.
let processor: ReturnType<typeof createProcessor> | undefined;

/**
 * Markdown → HTML an toàn. HTML thô trong Markdown bị loại bỏ (trừ <u>), và sanitize chạy TRƯỚC Shiki
 * để chỉ nội dung người viết bị lọc, còn style của Shiki thì giữ nguyên.
 */
export async function renderMarkdown(markdown: string): Promise<RenderedMarkdown> {
  processor ??= createProcessor();
  const file = await processor.process(markdown);
  return { html: String(file), headings: (file.data.headings as Heading[] | undefined) ?? [] };
}
