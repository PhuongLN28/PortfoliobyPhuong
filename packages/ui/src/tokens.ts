// Design tokens — lấy từ Figma "Porfolio" (PLAN.md mục 3). Không đoán giá trị, sửa ở đây.
export const colors = {
  bg: '#FAFAF7',
  bgAlt: '#F1F4F7',
  surface: '#FFFFFF',
  surface2: '#F0F5F9',
  border: '#E2E7EE',
  text: '#0F172A',
  muted: '#5B6472',
  // Giữ đúng Figma theo quyết định của chủ site, dù chỉ đạt ~3.6:1 trên nền sáng (xem DECISIONS.md D11).
  accent: '#0D9488',
  accentHover: '#0B7F75',
  accentBright: '#5EEAD4',
  violet: '#7C3AED',
  codeBg: '#121822',
  codeText: '#E6EDF3',
  danger: '#DC2626',
  // Chữ thân bài trong Document của Editor / trang đọc bài
  prose: '#333C4A',
  codeMuted: '#99A6B2',
  // Chữ phụ trên nền tối (panel Sign in)
  onDarkMuted: '#99A6B8',
  // Terminal card (đo từ Figma node Hero > Terminal Card)
  terminal: {
    border: '#232A36',
    titleBar: '#181F2B',
    comment: '#8B949E',
    key: '#A78BFA',
    dotRed: '#FF5E57',
    dotYellow: '#FFBD2E',
    dotGreen: '#29C940',
  },
  cat: {
    llm: { tint: '#EFEAFE', ink: '#7C3AED' },
    cv: { tint: '#E0F7F2', ink: '#0D9488' },
    edge: { tint: '#FEF3DE', ink: '#B46509' },
    backend: { tint: '#E7F0FE', ink: '#2563EB' },
    // Figma chưa định nghĩa màu cho Career: dùng nền chip + chữ slate (xem DECISIONS.md)
    career: { tint: '#F0F5F9', ink: '#475569' },
  },
  status: {
    draft: { bg: '#FEF3DE', fg: '#B46509' },
    published: { bg: '#E0F7F2', fg: '#0D9488' },
    scheduled: { bg: '#E7F0FE', fg: '#2563EB' },
  },
} as const;

export const shadows = {
  card: '0 4px 16px rgba(15,23,42,0.05)',
  terminal: '0 24px 48px rgba(15,23,42,0.18)',
} as const;

export const radii = {
  chip: '9999px',
  button: '10px',
  input: '10px',
  link: '16px',
  card: '20px',
  featured: '24px',
  table: '14px',
} as const;
