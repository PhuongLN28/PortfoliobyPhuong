// Toàn bộ nội dung portfolio. Chữ lấy chính xác từ Figma node 6:25 — không hard-code trong JSX.
import type { TerminalLine } from '@phuong/ui';

export const site = {
  name: 'Ly Nhat Phuong',
  title: 'Ly Nhat Phuong — AI Engineer',
  description:
    'AI Engineer building AI that sees, reads and reasons: LLM pipelines, Computer Vision and Edge AI. Python, FastAPI, LangChain, YOLO, OpenCV.',
  url: 'https://phuong.ai',
  cvHref: '/LyNhatPhuong-CV.pdf',
} as const;

/** Trên trang khác trang chủ, link anchor phải trỏ về "/#id". */
export function navLinks(onHome: boolean) {
  return nav.links.map((l) =>
    l.href.startsWith('#') && !onHome ? { ...l, href: `/${l.href}` } : l,
  );
}

export const nav = {
  logo: { name: 'phuong', suffix: '.ai' },
  links: [
    { label: 'About', href: '#about' },
    { label: 'Experience', href: '#experience' },
    { label: 'Projects', href: '#projects' },
    { label: 'Skills', href: '#skills' },
    { label: 'Blogs', href: '/blog' },
    { label: 'Contact', href: '#contact' },
  ],
  cta: { label: 'Download CV', href: site.cvHref },
} as const;

export const hero = {
  badge: 'AI Engineer',
  name: 'Ly Nhat Phuong',
  lead: [
    { text: 'Building AI that ' },
    { text: 'sees, reads and reasons', accent: true },
    { text: ' — from LLM pipelines to Computer Vision on the edge.' },
  ],
  body: 'Python-first AI Engineer with 2+ years turning research into shipped products: document intelligence with LLMs, virtual try-on with Computer Vision, and real-time models running on AI boxes.',
  primaryCta: { label: 'View projects  →', href: '#projects' },
  secondaryCta: { label: 'Get in touch', href: '#contact' },
} as const;

const p = (text: string) => ({ kind: 'plain', text }) as const;
const k = (text: string) => ({ kind: 'key', text }) as const;
const s = (text: string) => ({ kind: 'string', text }) as const;

export const terminal: { filename: string; lines: readonly TerminalLine[] } = {
  filename: 'profile.py',
  lines: [
    [{ kind: 'comment', text: '$ python profile.py' }],
    [p('{')],
    [p('  '), k('"name"'), p(': '), s('"Ly Nhat Phuong"'), p(',')],
    [p('  '), k('"role"'), p(': '), s('"AI Engineer"'), p(',')],
    [p('  '), k('"company"'), p(': '), s('"CTPL Technology"'), p(',')],
    [p('  '), k('"focus"'), p(': ['), s('"LLM"'), p(', '), s('"Computer Vision"'), p(',')],
    [p('            '), s('"Edge AI"'), p('],')],
    [p('  '), k('"stack"'), p(': ['), s('"Python"'), p(', '), s('"FastAPI"'), p(',')],
    [p('            '), s('"LangChain"'), p(', '), s('"YOLO"'), p(', '), s('"OpenCV"'), p('],')],
    [p('  '), k('"status"'), p(': '), s('"building '), { kind: 'cursor', text: '▍' }, s('"')],
    [p('}')],
  ],
};

export const stats = [
  { value: '2+', label: 'years building AI products' },
  { value: '10+', label: 'AI projects delivered' },
  { value: '3', label: 'companies: FPT Software, Xink Group, CTPL' },
  { value: '2–3', label: 'person teams led' },
] as const;

export const about = {
  eyebrow: '01 — About',
  title: 'From notebook to production',
  body: "I'm Phuong, an AI Engineer who loves the moment a model leaves the notebook and starts solving a real problem. I started at FPT Software fine-tuning OCR models and building RAG chatbots, led small teams shipping Computer Vision and LLM products at Xink Group, and now build Edge AI and document-intelligence systems at CTPL Technology.",
  focus: [
    { title: 'LLM applications', description: 'RAG, chatbots, structured data extraction' },
    { title: 'Computer Vision', description: 'Detection, segmentation, AR try-on' },
    { title: 'Edge AI', description: 'Models on AI boxes, served via FastAPI' },
  ],
} as const;

export const experience = {
  eyebrow: '02 — Experience',
  title: 'Where I have built things',
  items: [
    {
      period: '03/2026 — Now',
      company: 'CTPL Technology',
      role: 'AI Engineer',
      // Dự án outsource: không ghi tên công ty khách hàng (PLAN.md mục 6).
      body: 'Developing Computer Vision applications deployed on edge devices such as AI boxes. On an outsourced project for a construction survey, design & consulting company, I extract and validate data from bidding documents with LLMs, and build FastAPI services that connect the software system with the AI modules.',
      stack: ['Python', 'Computer Vision', 'Edge AI', 'LLM', 'FastAPI'],
    },
    {
      period: '03/2025 — 02/2026',
      company: 'Xink Group',
      role: 'AI Engineer',
      body: 'Built internal AI products across three areas: Computer Vision (virtual lipstick and nail try-on, hairstyle classification and recommendation), LLM-powered chatbots for Lark and Facebook Messenger, and data extraction with a fine-tuned Small Language Model feeding CRM/ERP systems such as Odoo. Led teams of 2–3 members.',
      stack: [
        'Python',
        'FlaskAPI',
        'OpenAI API',
        'LangChain',
        'Dify',
        'Mediapipe',
        'OpenCV',
        'PostgreSQL',
        'Odoo',
      ],
    },
    {
      period: '02/2024 — 03/2025',
      company: 'FPT Software Quy Nhon',
      role: 'Fresher AI Engineer · FHM.QAI',
      body: 'Fine-tuned PaddleOCR text recognition for multilingual European documents, built a RAG chatbot for HR on LangChain, ChromaDB and Elasticsearch, and led training of YOLOv8/v11 models for logo detection and segmentation in sports broadcasts.',
      stack: ['PaddleOCR', 'LangChain', 'ChromaDB', 'Elasticsearch', 'YOLOv8/v11', 'OpenCV'],
    },
  ],
} as const;

export const projects = {
  eyebrow: '03 — Projects',
  title: 'Selected work',
  items: [
    {
      category: 'LLM · Document AI',
      title: 'Bid Document Intelligence',
      description:
        'Extracts data from construction tender documents, checks it for correctness and consistency, and automates the workflow with LLMs behind a FastAPI service.',
      stack: ['Python', 'LLM', 'FastAPI'],
    },
    {
      category: 'Edge AI',
      title: 'Vision on AI Boxes',
      description:
        'Computer Vision applications running on edge AI boxes, with APIs linking on-device models to the main software system.',
      stack: ['Python', 'Computer Vision', 'FastAPI'],
    },
    {
      category: 'Computer Vision',
      title: 'Virtual Lipstick & Nail Try-on',
      description:
        'Real-time AR try-on that tracks lips and hands to preview lipstick shades and nail designs on the user’s own photo.',
      stack: ['Mediapipe', 'OpenCV', 'NumPy'],
    },
    {
      category: 'CV + LLM',
      title: 'Hairstyle Recommender',
      description:
        'Classifies face and hair from a user photo, then suggests hairstyles that fit, combining vision features with an LLM.',
      stack: ['OpenCV', 'OpenAI API', 'LangChain'],
    },
    {
      category: 'LLM · Chatbot',
      title: 'Omnichannel AI Chatbots',
      description:
        'Chatbot backends connecting LLMs to Lark and Facebook Messenger, with session management, product consultation and lead collection.',
      stack: ['Dify', 'LangChain', 'FlaskAPI', 'PostgreSQL'],
    },
    {
      category: 'Computer Vision',
      title: 'Sports Broadcast Logo Detection',
      description:
        'Detection and segmentation of brand logos in NBA and football broadcasts to support content censorship, from annotation to evaluation.',
      stack: ['YOLOv8/v11', 'Labelme', 'Python'],
    },
  ],
} as const;

export const skills = {
  eyebrow: '04 — Skills',
  title: 'Toolbox',
  groups: [
    {
      title: 'Computer Vision',
      items: ['YOLOv8 / v11', 'OpenCV', 'Mediapipe', 'PaddleOCR', 'Labelme', 'Edge AI'],
    },
    {
      title: 'LLM & RAG',
      items: [
        'LangChain',
        'Dify',
        'OpenAI API',
        'RAG',
        'ChromaDB',
        'Elasticsearch',
        'SLM fine-tuning',
      ],
    },
    {
      title: 'Backend & Data',
      items: ['Python', 'FastAPI', 'Flask', 'PostgreSQL', 'Odoo', 'REST APIs'],
    },
    {
      title: 'Ways of working',
      items: ['Team lead (2–3)', 'ClickUp', 'Technical writing', 'Model evaluation', 'English'],
    },
  ],
} as const;

export const contact = {
  eyebrow: '05 — Contact',
  title: 'Let’s build something intelligent.',
  body: 'Open to conversations about LLM, Computer Vision and Edge AI products. The fastest way to reach me is one of the links below.',
  links: [
    { label: 'Email', handle: 'lynhatphuong91@gmail.com', href: 'mailto:lynhatphuong91@gmail.com' },
    { label: 'GitHub', handle: 'github.com/PhuongLN28', href: 'https://github.com/PhuongLN28' },
    {
      label: 'LinkedIn',
      handle: 'in/phuong-ly-b9b62519b',
      href: 'https://linkedin.com/in/phuong-ly-b9b62519b',
    },
    { label: 'Facebook', handle: 'fb.com/ISTP28', href: 'https://facebook.com/ISTP28' },
  ],
} as const;

export const footer = {
  left: '© 2026 Ly Nhat Phuong',
  right: 'phuong.ai — AI Engineer',
} as const;
