'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link';
import IdeaInput from '@/components/IdeaInput';
import IdeaCard from '@/components/IdeaCard';
import { Inspiration } from '@prisma/client';
import { Plus, Lightbulb, Calendar, CheckCircle, Settings, LogOut, LogIn, Search, RefreshCw } from 'lucide-react';

interface ExtendedInspiration extends Inspiration { user: { id: string; email: string | null; name: string | null } }
type Filter = 'ALL' | 'ORIGINAL' | 'BUILDING' | 'ACHIEVED';
type SortOrder = 'newest' | 'oldest' | 'updated';

export default function HomePageClient() {
  const { data: session, status } = useSession();
  const [inspirations, setInspirations] = useState<ExtendedInspiration[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('ALL');
  const [query, setQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [listError, setListError] = useState('');
  const [notice, setNotice] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkUpdating, setIsBulkUpdating] = useState(false);
  const [inspirationForPlan, setInspirationForPlan] = useState('');
  const [implementationPlan, setImplementationPlan] = useState('');
  const [implementationModel, setImplementationModel] = useState('');
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const isSignedIn = status === 'authenticated';

  const fetchInspirations = useCallback(async () => {
    if (!isSignedIn) return;
    setIsLoading(true); setListError('');
    try {
      const response = await fetch('/api/inspirations');
      if (response.status === 401) { await signOut(); return; }
      if (!response.ok) throw new Error('灵感列表暂时无法加载，请重试。');
      const data = await response.json();
      setInspirations(data.inspirations || []);
    } catch (error) {
      console.error('Failed to load inspirations:', error);
      setListError(error instanceof Error ? error.message : '网络连接失败，请检查网络后重试。');
    } finally { setIsLoading(false); }
  }, [isSignedIn]);

  useEffect(() => {
    if (status === 'authenticated') void fetchInspirations();
    else if (status === 'unauthenticated') { setInspirations([]); setIsLoading(false); }
  }, [status, fetchInspirations]);

  const showNotice = (message: string) => { setNotice(message); window.setTimeout(() => setNotice(''), 3000); };
  const handleStatusChange = async (id: string, nextStatus: string) => {
    try {
      const response = await fetch(`/api/inspirations/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: nextStatus }) });
      if (!response.ok) throw new Error();
      setInspirations((items) => items.map((item) => item.id === id ? { ...item, status: nextStatus as Inspiration['status'], updatedAt: new Date() } : item));
      showNotice('灵感状态已更新');
    } catch { showNotice('更新失败，请重试'); }
  };

  const toggleSelected = (id: string, selected: boolean) => {
    setSelectedIds((current) => selected ? Array.from(new Set([...current, id])) : current.filter((item) => item !== id));
  };

  const runBulkAction = async (payload: { action: 'delete' } | { action: 'status'; status: string }) => {
    if (!selectedIds.length || isBulkUpdating) return;
    if (payload.action === 'delete' && !window.confirm(`确定永久删除选中的 ${selectedIds.length} 条灵感吗？此操作无法撤销。`)) return;
    setIsBulkUpdating(true);
    try {
      const response = await fetch('/api/inspirations/bulk', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...payload, ids: selectedIds }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || '批量操作失败');
      if (payload.action === 'delete') setInspirations((current) => current.filter((item) => !selectedIds.includes(item.id)));
      else setInspirations((current) => current.map((item) => selectedIds.includes(item.id) ? { ...item, status: payload.status } : item));
      showNotice(payload.action === 'delete' ? `已删除 ${data.count} 条灵感` : `已更新 ${data.count} 条灵感状态`);
      setSelectedIds([]);
    } catch (error) { showNotice(error instanceof Error ? error.message : '批量操作失败，请重试'); }
    finally { setIsBulkUpdating(false); }
  };

  const handleGetImplementationPlan = async (): Promise<boolean> => {
    if (!inspirationForPlan.trim()) { showNotice('请先输入灵感内容'); return false; }
    if (!isSignedIn) { showNotice('请先登录才能获取实施方案'); return false; }
    setIsGeneratingPlan(true); setImplementationPlan(''); setImplementationModel('');
    try {
      const response = await fetch('/api/parse-idea', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idea: inspirationForPlan }) });
      const data = await response.json();
      if (!response.ok || !data.success || !data.suggestion) { showNotice(`方案生成失败：${data.error || '请稍后重试'}`); return false; }
      setImplementationPlan(data.suggestion); setImplementationModel(data.model || ''); return true;
    } catch (error) { console.error('Failed to generate implementation plan:', error); showNotice('网络连接失败，方案未生成，请重试'); return false; }
    finally { setIsGeneratingPlan(false); }
  };

  const filteredInspirations = inspirations.filter((item) => (filter === 'ALL' || item.status === filter) && item.content.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())).sort((a, b) => sortOrder === 'oldest' ? new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime() : sortOrder === 'updated' ? new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime() : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const stats = { total: inspirations.length, original: inspirations.filter((i) => i.status === 'ORIGINAL').length, building: inspirations.filter((i) => i.status === 'BUILDING').length, achieved: inspirations.filter((i) => i.status === 'ACHIEVED').length };

  if (status === 'loading' || (isSignedIn && isLoading)) return <div className="flex min-h-screen items-center justify-center" role="status" aria-label="正在加载"><div className="h-12 w-12 animate-spin rounded-full border-b-2 border-primary" /></div>;

  const tabs: { value: Filter; label: string; count: number }[] = [{ value: 'ALL', label: '全部', count: stats.total }, { value: 'ORIGINAL', label: '构想中', count: stats.original }, { value: 'BUILDING', label: '进行中', count: stats.building }, { value: 'ACHIEVED', label: '已完成', count: stats.achieved }];
  return <div className="min-h-screen">
    <header className="mb-8"><div className="mb-6 flex flex-wrap items-center justify-between gap-4"><Link href="/" className="block rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><h1 className="mb-1 text-2xl font-bold text-gray-900 sm:text-4xl">✨ 灵感空间</h1><p className="hidden text-sm text-gray-600 sm:block sm:text-lg">记录并实现你的每一个灵感</p></Link>
      <div className="flex items-center gap-3">{isSignedIn ? <><span className="hidden text-gray-700 sm:inline">你好，{session.user?.name || session.user?.email}</span><Link href="/admin/settings" aria-label="设置" title="设置" className="rounded p-1 text-gray-500 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><Settings className="h-6 w-6" /></Link><button onClick={() => signOut()} aria-label="退出登录" title="退出登录" className="rounded p-1 text-gray-500 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><LogOut className="h-6 w-6" /></button></> : <><Link href="/auth/signin" className="inline-flex min-h-10 items-center rounded-lg border border-primary px-4 py-2 text-primary hover:bg-primary/5"><LogIn className="mr-2 h-4 w-4" />登录</Link><Link href="/auth/signup" className="inline-flex min-h-10 items-center rounded-lg bg-primary px-4 py-2 text-white hover:bg-primary/90">免费开始</Link></>}</div>
    </div>
    {isSignedIn && inspirations.length > 0 && <div className="mx-auto mb-6 grid max-w-4xl grid-cols-2 gap-3 md:grid-cols-4">{[{ icon: Lightbulb, label: '总灵感', count: stats.total }, { icon: Calendar, label: '构想中', count: stats.original }, { icon: Plus, label: '进行中', count: stats.building }, { icon: CheckCircle, label: '已完成', count: stats.achieved }].map(({ icon: Icon, label, count }) => <div key={label} className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm"><div className="mb-1 flex items-center gap-2 text-sm text-gray-600"><Icon className="h-4 w-4 text-primary" />{label}</div><p className="text-2xl font-bold text-gray-900">{count}</p></div>)}</div>}</header>
    <div className="space-y-8">
      {isSignedIn && <IdeaInput onIdeaAdded={() => void fetchInspirations()} implementationPlan={implementationPlan} implementationModel={implementationModel} isGeneratingPlan={isGeneratingPlan} handleGetImplementationPlan={handleGetImplementationPlan} inspirationForPlan={inspirationForPlan} setInspirationForPlan={setInspirationForPlan} />}
      {isSignedIn ? <>
        {inspirations.length > 0 && <div className="mx-auto w-full max-w-4xl"><div className="mb-4 flex flex-col gap-3 sm:flex-row"><label className="relative flex-1"><span className="sr-only">搜索灵感</span><Search aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索灵感…" className="w-full rounded-lg border bg-white py-2 pl-9 pr-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" /></label><label className="sr-only" htmlFor="inspiration-sort">排序灵感</label><select id="inspiration-sort" value={sortOrder} onChange={(e) => setSortOrder(e.target.value as SortOrder)} className="rounded-lg border bg-white px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><option value="newest">最新创建</option><option value="updated">最近更新</option><option value="oldest">最早创建</option></select></div><div className="flex flex-wrap gap-2">{tabs.map((tab) => <button key={tab.value} onClick={() => setFilter(tab.value)} aria-pressed={filter === tab.value} className={`min-h-10 rounded-lg px-4 py-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${filter === tab.value ? 'bg-primary text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>{tab.label} ({tab.count})</button>)}</div></div>}
        <section className="mx-auto w-full max-w-4xl space-y-4">{notice && <p role="status" className="rounded-lg bg-blue-50 p-3 text-blue-800">{notice}</p>}{listError && <div role="alert" className="rounded-lg bg-red-50 p-4 text-red-800">{listError}<button onClick={() => void fetchInspirations()} className="ml-3 inline-flex items-center underline"><RefreshCw className="mr-1 h-4 w-4" />重试</button></div>}
          {filteredInspirations.length > 0 && <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 sm:flex-row sm:items-center"><label className="inline-flex items-center gap-2 px-1 text-sm font-medium text-slate-700"><input type="checkbox" checked={filteredInspirations.length > 0 && filteredInspirations.every((item) => selectedIds.includes(item.id))} onChange={(e) => setSelectedIds(e.target.checked ? Array.from(new Set([...selectedIds, ...filteredInspirations.map((item) => item.id)])) : selectedIds.filter((id) => !filteredInspirations.some((item) => item.id === id)))} className="h-4 w-4 rounded border-gray-300 text-blue-700 focus:ring-blue-600" />全选当前结果</label><span className="text-sm text-slate-500">已选 {selectedIds.length} 条</span><div className="flex flex-wrap gap-2 sm:ml-auto"><select aria-label="批量设置状态" defaultValue="" disabled={!selectedIds.length || isBulkUpdating} onChange={(e) => { if (e.target.value) void runBulkAction({ action: 'status', status: e.target.value }); e.currentTarget.value = ''; }} className="min-h-9 rounded-md border border-slate-300 bg-white px-2 text-sm disabled:opacity-50"><option value="" disabled>批量改状态…</option><option value="ORIGINAL">构想中</option><option value="BUILDING">进行中</option><option value="ACHIEVED">已完成</option></select><button onClick={() => void runBulkAction({ action: 'delete' })} disabled={!selectedIds.length || isBulkUpdating} className="min-h-9 rounded-md border border-red-200 px-3 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50">{isBulkUpdating ? '处理中…' : '批量删除'}</button></div></div>}
          {filteredInspirations.length > 0 ? <div className="grid gap-4">{filteredInspirations.map((inspiration) => <IdeaCard key={inspiration.id} inspiration={inspiration} onStatusChange={handleStatusChange} selected={selectedIds.includes(inspiration.id)} onSelectionChange={toggleSelected} />)}</div> : <div className="py-12 text-center"><div className="mx-auto max-w-md"><div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10"><Lightbulb className="h-8 w-8 text-primary" /></div><h2 className="mb-2 text-xl font-semibold text-gray-900">{inspirations.length === 0 ? '开始记录你的第一个灵感' : '没有找到匹配的灵感'}</h2><p className="text-gray-600">{inspirations.length === 0 ? '写下一个小想法，AI 可以帮你整理成可执行的步骤。' : '试试其他关键词或筛选条件。'}</p></div></div>}</section>
      </> : <div className="py-16 text-center"><div className="mx-auto max-w-md"><div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10"><Lightbulb className="h-10 w-10 text-primary" /></div><h2 className="mb-4 text-2xl font-bold text-gray-900">欢迎来到灵感空间</h2><p className="mb-8 text-gray-600">记录一个想法，获取可执行的 AI 方案，再一步步把灵感变成现实。例如：每周花三小时做一个帮助我学习英语的小工具。</p><Link href="/auth/signup" className="inline-flex min-h-12 items-center rounded-lg bg-primary px-6 py-3 font-medium text-white hover:bg-primary/90">免费创建账户</Link></div></div>}
    </div>
  </div>;
}
