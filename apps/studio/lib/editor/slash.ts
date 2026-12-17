import { Extension, type Editor, type Range } from '@tiptap/core';
import Suggestion, { type SuggestionKeyDownProps, type SuggestionProps } from '@tiptap/suggestion';
import { PluginKey } from '@tiptap/pm/state';

export type SlashItem = {
  id: 'text' | 'heading' | 'code' | 'image' | 'quote' | 'divider';
  title: string;
  /** Từ khoá phụ để lọc khi gõ sau dấu "/". */
  keywords: string[];
  run: (ctx: { editor: Editor; range: Range; pickImage: () => void }) => void;
};

/** Sáu lệnh của slash menu theo Figma (Editor > Slash menu). */
export const SLASH_ITEMS: SlashItem[] = [
  {
    id: 'text',
    title: 'Text',
    keywords: ['paragraph', 'p', 'plain'],
    run: ({ editor, range }) => editor.chain().focus().deleteRange(range).setParagraph().run(),
  },
  {
    id: 'heading',
    title: 'Heading',
    keywords: ['h1', 'h2', 'h3', 'title', 'section'],
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).setHeading({ level: 2 }).run(),
  },
  {
    id: 'code',
    title: 'Code block',
    keywords: ['code', 'pre', 'snippet', 'fence'],
    run: ({ editor, range }) => editor.chain().focus().deleteRange(range).setCodeBlock().run(),
  },
  {
    id: 'image',
    title: 'Image',
    keywords: ['img', 'picture', 'photo', 'upload'],
    run: ({ editor, range, pickImage }) => {
      editor.chain().focus().deleteRange(range).run();
      pickImage();
    },
  },
  {
    id: 'quote',
    title: 'Quote',
    keywords: ['blockquote', 'cite'],
    run: ({ editor, range }) => editor.chain().focus().deleteRange(range).setBlockquote().run(),
  },
  {
    id: 'divider',
    title: 'Divider',
    keywords: ['hr', 'rule', 'line', 'separator'],
    run: ({ editor, range }) => editor.chain().focus().deleteRange(range).setHorizontalRule().run(),
  },
];

export function filterSlashItems(query: string): SlashItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return SLASH_ITEMS;
  return SLASH_ITEMS.filter(
    (i) => i.title.toLowerCase().includes(q) || i.keywords.some((k) => k.startsWith(q)),
  );
}

/**
 * Cầu nối giữa plugin Suggestion (ProseMirror) và component React `SlashMenu`.
 * Component gán các hàm này khi mount; extension chỉ gọi qua đối tượng ổn định.
 */
export type SlashBridge = {
  onStart: (props: SuggestionProps<SlashItem, SlashItem>) => void;
  onUpdate: (props: SuggestionProps<SlashItem, SlashItem>) => void;
  onKeyDown: (props: SuggestionKeyDownProps) => boolean;
  onExit: () => void;
  pickImage: () => void;
};

export function createSlashBridge(): SlashBridge {
  return { onStart() {}, onUpdate() {}, onKeyDown: () => false, onExit() {}, pickImage() {} };
}

export const slashPluginKey = new PluginKey('studioSlashCommand');

export function SlashCommand(bridge: SlashBridge) {
  return Extension.create({
    name: 'slashCommand',
    addProseMirrorPlugins() {
      return [
        Suggestion<SlashItem, SlashItem>({
          editor: this.editor,
          pluginKey: slashPluginKey,
          char: '/',
          // Không mở trong code block, nơi "/" là ký tự bình thường.
          allow: ({ state, range }) => !state.doc.resolve(range.from).parent.type.spec.code,
          items: ({ query }) => filterSlashItems(query),
          command: ({ editor, range, props }) =>
            props.run({ editor, range, pickImage: () => bridge.pickImage() }),
          render: () => ({
            onStart: (p) => bridge.onStart(p),
            onUpdate: (p) => bridge.onUpdate(p),
            onKeyDown: (p) => bridge.onKeyDown(p),
            onExit: () => bridge.onExit(),
          }),
        }),
      ];
    },
  });
}
