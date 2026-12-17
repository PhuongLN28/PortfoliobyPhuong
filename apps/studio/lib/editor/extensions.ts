import { mergeAttributes, type Extensions } from '@tiptap/core';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import StarterKit from '@tiptap/starter-kit';
import { common, createLowlight } from 'lowlight';
import { Markdown, type MarkdownStorage } from 'tiptap-markdown';
import { SlashCommand, type SlashBridge } from './slash';

const lowlight = createLowlight(common);

/** Lấy Markdown hiện tại của editor (tiptap-markdown gắn vào `editor.storage.markdown`). */
export function getMarkdown(editor: { storage: object }): string {
  return (editor.storage as { markdown: MarkdownStorage }).markdown.getMarkdown();
}

/** Code block có nhãn ngôn ngữ (data-language) để CSS hiển thị như Figma: "python" ở góc trên trái. */
const CodeBlock = CodeBlockLowlight.extend({
  renderHTML({ node, HTMLAttributes }) {
    const lang = node.attrs.language as string | null;
    return [
      'pre',
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        'data-language': lang || 'text',
      }),
      ['code', { class: lang ? `${this.options.languageClassPrefix}${lang}` : null }, 0],
    ];
  },
}).configure({ lowlight });

/**
 * Bộ extension của editor. Nội dung lưu dạng Markdown (tiptap-markdown):
 * - `html: true` để gạch chân serialise thành `<u>…</u>` (renderMarkdown cho phép đúng thẻ này).
 * - Phím tắt Markdown (`##`, `**`, ```` ``` ````, `- `, `> `) đến từ input rules của StarterKit.
 */
export function createExtensions(slash: SlashBridge): Extensions {
  return [
    StarterKit.configure({
      codeBlock: false,
      heading: { levels: [1, 2, 3] },
      link: {
        openOnClick: false,
        autolink: true,
        defaultProtocol: 'https',
        protocols: ['mailto'],
        HTMLAttributes: { rel: 'noopener noreferrer nofollow' },
      },
    }),
    CodeBlock,
    Image.configure({ allowBase64: false }),
    Placeholder.configure({ placeholder: 'Start writing… type “/” for commands' }),
    Markdown.configure({ html: true, tightLists: true, linkify: false, transformPastedText: true }),
    SlashCommand(slash),
  ];
}
