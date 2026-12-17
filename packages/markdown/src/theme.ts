import type { ThemeRegistration } from 'shiki';

// Màu code block theo Figma (Editor > Code block): nền #121822, chữ #E6EDF3, keyword #C4B5FD.
export const phuongDark: ThemeRegistration = {
  name: 'phuong-dark',
  type: 'dark',
  colors: {
    'editor.background': '#121822',
    'editor.foreground': '#E6EDF3',
  },
  tokenColors: [
    {
      scope: ['keyword', 'storage', 'keyword.control', 'keyword.operator.new'],
      settings: { foreground: '#C4B5FD' },
    },
    { scope: ['string', 'string.quoted', 'string.template'], settings: { foreground: '#5EEAD4' } },
    {
      scope: ['comment', 'punctuation.definition.comment'],
      settings: { foreground: '#8B949E', fontStyle: 'italic' },
    },
    {
      scope: ['constant.numeric', 'constant.language', 'constant.character.escape'],
      settings: { foreground: '#FBBF24' },
    },
    {
      scope: ['entity.name.function', 'support.function', 'meta.function-call'],
      settings: { foreground: '#93C5FD' },
    },
    {
      scope: ['entity.name.type', 'entity.name.class', 'support.class', 'support.type'],
      settings: { foreground: '#F9A8D4' },
    },
    { scope: ['variable.parameter', 'meta.attribute'], settings: { foreground: '#E6EDF3' } },
  ],
};
