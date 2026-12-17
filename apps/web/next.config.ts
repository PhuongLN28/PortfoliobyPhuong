import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@phuong/ui', '@phuong/markdown'],
  reactStrictMode: true,
  // Mặc định Next 15 stream <meta> xuống <body> cho trình duyệt thường (chỉ bot mới nhận trong <head>),
  // nên Lighthouse báo "không có meta description" ở trang động như /blog. Ép mọi client nhận
  // metadata ngay trong <head>; metadata của trang này là tĩnh nên không làm chậm gì.
  htmlLimitedBots: /.*/,
};

export default nextConfig;
