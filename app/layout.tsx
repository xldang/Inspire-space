import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import AuthProvider from '@/components/AuthProvider';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: '灵感空间 - 记录灵感并付诸行动',
  description: '记录每一个灵感，借助 AI 将想法整理成可执行的行动方案。',
  keywords: '灵感管理, AI 助手, 创意记录, 行动计划, 个人工具',
  authors: [{ name: '灵感空间' }],
  openGraph: {
    title: '灵感空间 - 记录灵感并付诸行动',
    description: '从一个想法开始，逐步整理并实现你的灵感。',
    url: 'https://www.fallinai.cn',
    type: 'website',
    siteName: '灵感空间',
  },
  twitter: {
    card: 'summary_large_image',
    title: '灵感空间 - 记录灵感并付诸行动',
    description: '把灵感整理成可执行的行动方案。',
  },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="zh-CN" className={`${inter.variable} ${inter.className}`}><body className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50"><AuthProvider><main className="container mx-auto px-4 py-8">{children}</main></AuthProvider></body></html>;
}
