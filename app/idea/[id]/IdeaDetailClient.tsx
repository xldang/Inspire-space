'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Inspiration, User } from '@prisma/client';
import { ArrowLeft, Lightbulb, Calendar, Loader2, Trash2, Edit, FileText, Sparkles, Rocket, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';
import ReactMarkdown from 'react-markdown';

interface ExtendedInspiration extends Inspiration { user: User; }
interface Props { inspiration: ExtendedInspiration; }

export default function IdeaDetailClient({ inspiration }: Props) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [plan, setPlan] = useState(inspiration.implementationPlan || '');
  const [error, setError] = useState('');
  const id = inspiration.id;

  const generatePlan = async () => {
    setIsGenerating(true); setError('');
    try {
      const response = await fetch('/api/parse-idea', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idea: inspiration.content }) });
      const data = await response.json();
      if (!response.ok || !data.success || !data.suggestion) throw new Error(data.error || '方案生成失败，请稍后重试。');
      const save = await fetch(`/api/inspirations/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ implementationPlan: data.suggestion }) });
      if (!save.ok) throw new Error('方案已生成，但保存失败，请重试。');
      setPlan(data.suggestion);
    } catch (err) { setError(err instanceof Error ? err.message : '网络错误，请稍后重试。'); }
    finally { setIsGenerating(false); }
  };

  const handleDelete = async () => {
    if (!window.confirm('确定要永久删除这条灵感吗？此操作无法撤销。')) return;
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/inspirations/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('删除失败，请稍后重试。');
      router.push('/'); router.refresh();
    } catch (err) { setError(err instanceof Error ? err.message : '删除失败，请稍后重试。'); setIsDeleting(false); }
  };

  const statusLabels = { ORIGINAL: '构想中', BUILDING: '进行中', ACHIEVED: '已完成' };
  const jsonLd = { '@context': 'https://schema.org', '@type': 'Article', headline: inspiration.content.substring(0, 50), description: (inspiration.suggestion || inspiration.content).substring(0, 150), datePublished: inspiration.createdAt.toISOString(), dateModified: inspiration.updatedAt.toISOString() };

  return <div className="mx-auto max-w-4xl">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    <Link href="/" className="mb-6 inline-flex items-center text-gray-600 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><ArrowLeft className="mr-2 h-4 w-4" />返回首页</Link>
    <article className="rounded-xl bg-white p-4 shadow-lg sm:p-8">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10"><Lightbulb className="h-6 w-6 text-primary" /></div><div><h1 className="text-2xl font-bold text-gray-900">灵感详情</h1><p className="mt-1 flex items-center gap-1 text-sm text-gray-500"><Calendar className="h-4 w-4" />创建于 {format(new Date(inspiration.createdAt), 'yyyy年M月d日')}</p></div></div>
        <span className="rounded-full bg-blue-100 px-3 py-1 text-sm text-blue-800">{statusLabels[inspiration.status as keyof typeof statusLabels] || inspiration.status}</span>
      </header>
      <div className="space-y-8">
        <section><h2 className="mb-3 flex items-center gap-2 text-xl font-semibold"><FileText className="h-5 w-5 text-primary" />原始想法</h2><p className="whitespace-pre-wrap break-words text-gray-700">{inspiration.content}</p></section>
        {inspiration.suggestion && <section><h2 className="mb-3 flex items-center gap-2 text-xl font-semibold"><Sparkles className="h-5 w-5 text-primary" />AI 初步建议</h2><div className="prose max-w-none break-words"><ReactMarkdown>{inspiration.suggestion}</ReactMarkdown></div></section>}
        <section><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-xl font-semibold"><Rocket className="h-5 w-5 text-primary" />实施方案</h2><button onClick={generatePlan} disabled={isGenerating} className="inline-flex items-center rounded-lg bg-primary px-4 py-2 text-white hover:bg-primary/90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">{isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}{isGenerating ? '正在生成…' : plan ? '重新生成方案' : '生成实施方案'}</button></div>
          {error && <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {plan ? <div className="prose max-w-none break-words rounded-lg bg-slate-50 p-4"><ReactMarkdown>{plan}</ReactMarkdown></div> : <p className="text-sm text-gray-600">生成的方案会自动保存到这条灵感中，之后可随时回来查看。</p>}
        </section>
      </div>
      <div className="mt-10 flex flex-col justify-end gap-3 border-t pt-6 sm:flex-row"><Link href={`/idea/${id}/edit`} className="inline-flex items-center justify-center rounded-lg bg-gray-600 px-4 py-2 text-white hover:bg-gray-700"><Edit className="mr-2 h-5 w-5" />编辑</Link><button onClick={handleDelete} disabled={isDeleting} className="inline-flex items-center justify-center rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700 disabled:opacity-60">{isDeleting ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Trash2 className="mr-2 h-5 w-5" />}{isDeleting ? '正在删除…' : '删除灵感'}</button></div>
    </article>
  </div>;
}
