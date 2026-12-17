import type { Config } from 'tailwindcss';
import plugin from 'tailwindcss/plugin';
import { colors, radii, shadows } from './src/tokens';

// Font được nạp bằng next/font ở từng app và expose qua CSS variables.
const sans = 'var(--font-inter), ui-sans-serif, system-ui, sans-serif';
const display = 'var(--font-space-grotesk), ui-sans-serif, system-ui, sans-serif';
const mono = 'var(--font-jetbrains-mono), ui-monospace, SFMono-Regular, monospace';

// Typography cho nội dung bài viết: dùng cho trang đọc bài và vùng Document trong Editor.
const prosePlugin = plugin(({ addComponents }) => {
  addComponents({
    '.prose-post': {
      fontFamily: sans,
      fontSize: '18px',
      lineHeight: '175%',
      color: colors.prose,
      overflowWrap: 'break-word',
      '& > * + *': { marginTop: '22px' },
      '& h1, & h2, & h3': {
        fontFamily: display,
        fontWeight: '700',
        color: colors.text,
        scrollMarginTop: '110px',
      },
      '& h1': { fontSize: '36px', lineHeight: '115%', letterSpacing: '-0.02em', marginTop: '48px' },
      '& h2': { fontSize: '28px', lineHeight: '125%', letterSpacing: '-0.01em', marginTop: '44px' },
      '& h3': { fontSize: '22px', lineHeight: '130%', letterSpacing: '-0.01em', marginTop: '36px' },
      '& h1 + *, & h2 + *, & h3 + *': { marginTop: '14px' },
      '& a': { color: colors.accent, textDecoration: 'underline', textUnderlineOffset: '3px' },
      '& strong': { color: colors.text, fontWeight: '600' },
      '& ul, & ol': { paddingLeft: '24px' },
      '& ul': { listStyleType: 'disc' },
      '& ol': { listStyleType: 'decimal' },
      '& li + li': { marginTop: '6px' },
      '& li::marker': { color: colors.accent },
      '& blockquote': {
        borderLeft: `3px solid ${colors.accent}`,
        paddingLeft: '20px',
        color: colors.muted,
        fontStyle: 'italic',
      },
      '& hr': {
        border: '0',
        borderTop: `1px solid ${colors.border}`,
        marginTop: '40px',
        marginBottom: '40px',
      },
      '& img': { maxWidth: '100%', height: 'auto', borderRadius: '20px' },
      '& :not(pre) > code': {
        fontFamily: mono,
        fontSize: '0.88em',
        backgroundColor: colors.surface2,
        border: `1px solid ${colors.border}`,
        borderRadius: '6px',
        padding: '2px 6px',
      },
      '& table': {
        display: 'block',
        overflowX: 'auto',
        borderCollapse: 'collapse',
        fontSize: '15px',
        lineHeight: '150%',
      },
      '& th, & td': {
        border: `1px solid ${colors.border}`,
        padding: '10px 14px',
        textAlign: 'left',
      },
      '& th': { backgroundColor: colors.surface2, color: colors.text, fontWeight: '600' },
      // Code block (renderMarkdown bọc <pre> trong .code-block)
      '& .code-block': {
        backgroundColor: colors.codeBg,
        borderRadius: '14px',
        overflow: 'hidden',
        marginTop: '28px',
        marginBottom: '28px',
      },
      '& .code-block__head': {
        display: 'flex',
        justifyContent: 'space-between',
        padding: '20px 22px 0',
        fontFamily: mono,
        fontSize: '12px',
        lineHeight: '16px',
        color: colors.codeMuted,
      },
      '& .code-copy': {
        fontFamily: mono,
        fontSize: '12px',
        color: colors.codeMuted,
        cursor: 'pointer',
      },
      '& .code-copy:hover': { color: '#FFFFFF' },
      '& pre': {
        margin: '0',
        padding: '10px 22px 20px',
        overflowX: 'auto',
        fontFamily: mono,
        fontSize: '14px',
        lineHeight: '170%',
        borderRadius: '0',
      },
      '& pre code': { fontFamily: mono, background: 'none', border: '0', padding: '0' },
    },
  });
});

const preset: Partial<Config> = {
  plugins: [prosePlugin],
  theme: {
    extend: {
      colors: {
        bg: colors.bg,
        'bg-alt': colors.bgAlt,
        surface: colors.surface,
        surface2: colors.surface2,
        border: colors.border,
        text: colors.text,
        muted: colors.muted,
        accent: colors.accent,
        'accent-hover': colors.accentHover,
        'accent-bright': colors.accentBright,
        violet: colors.violet,
        'code-bg': colors.codeBg,
        'code-text': colors.codeText,
        danger: colors.danger,
        prose: colors.prose,
        'code-muted': colors.codeMuted,
        'on-dark-muted': colors.onDarkMuted,
        terminal: {
          border: colors.terminal.border,
          bar: colors.terminal.titleBar,
          comment: colors.terminal.comment,
          key: colors.terminal.key,
          red: colors.terminal.dotRed,
          yellow: colors.terminal.dotYellow,
          green: colors.terminal.dotGreen,
        },
      },
      fontFamily: {
        display: ['var(--font-space-grotesk)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['var(--font-inter)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['var(--font-jetbrains-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      fontSize: {
        'display-xl': ['88px', { lineHeight: '100%', letterSpacing: '-0.03em', fontWeight: '700' }],
        'display-lg': ['72px', { lineHeight: '105%', letterSpacing: '-0.03em', fontWeight: '700' }],
        h1: ['48px', { lineHeight: '110%', letterSpacing: '-0.02em', fontWeight: '700' }],
        h2: ['44px', { lineHeight: '115%', letterSpacing: '-0.02em', fontWeight: '700' }],
        'h3-xl': ['28px', { lineHeight: '125%', letterSpacing: '-0.01em', fontWeight: '700' }],
        'h3-lg': ['24px', { lineHeight: '120%', letterSpacing: '-0.01em', fontWeight: '700' }],
        'h3-md': ['22px', { lineHeight: '125%', letterSpacing: '-0.01em', fontWeight: '700' }],
        'h3-sm': ['20px', { lineHeight: '130%', fontWeight: '700' }],
        lead: ['30px', { lineHeight: '135%', letterSpacing: '-0.01em', fontWeight: '500' }],
        'body-xl': ['21px', { lineHeight: '170%' }],
        'body-lg': ['18px', { lineHeight: '170%' }],
        body: ['16px', { lineHeight: '170%' }],
        'body-sm': ['15px', { lineHeight: '165%' }],
        eyebrow: ['14px', { lineHeight: 'normal', letterSpacing: '0.08em', fontWeight: '500' }],
        'eyebrow-sm': [
          '12px',
          { lineHeight: 'normal', letterSpacing: '0.08em', fontWeight: '500' },
        ],
        'mono-md': ['14px', { lineHeight: 'normal', fontWeight: '500' }],
        'mono-sm': ['13px', { lineHeight: 'normal' }],
        'mono-xs': ['12px', { lineHeight: '160%' }],
      },
      borderRadius: {
        chip: radii.chip,
        btn: radii.button,
        input: radii.input,
        link: radii.link,
        card: radii.card,
        featured: radii.featured,
        table: radii.table,
      },
      boxShadow: {
        card: shadows.card,
        terminal: shadows.terminal,
      },
      maxWidth: { page: '1440px' },
      spacing: { nav: '98px' },
    },
  },
};

export default preset;
