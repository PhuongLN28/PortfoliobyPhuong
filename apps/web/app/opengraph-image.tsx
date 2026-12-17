import { ImageResponse } from 'next/og';

export const alt = 'Ly Nhat Phuong — AI Engineer';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        background: '#0F172A',
        color: '#fff',
        padding: 72,
      }}
    >
      <div style={{ display: 'flex', fontSize: 36 }}>
        phuong<span style={{ color: '#5EEAD4' }}>.ai</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div style={{ fontSize: 96, fontWeight: 700, letterSpacing: -3, lineHeight: 1 }}>
          Ly Nhat Phuong
        </div>
        <div style={{ fontSize: 40, color: '#5EEAD4' }}>
          AI Engineer · LLM · Computer Vision · Edge AI
        </div>
      </div>
    </div>,
    size,
  );
}
