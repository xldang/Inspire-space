'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, KeyRound, Loader2, Plus, Sparkles, X } from 'lucide-react';

const DEFAULT_SYSTEM_PROMPT = `你是一位创意实践助手。请将用户提供的灵感整理成具体、可执行的行动方案。

要求：
1. 方案具体且可操作
2. 使用清晰的步骤
3. 考虑时间与资源限制
4. 使用中文回答
5. 保持简洁但完整

格式：
## 最小可实现方案
### 第一步：[具体行动]
[详细说明]
### 第二步：[具体行动]
[详细说明]
### 第三步：[具体行动]
[详细说明]
### 预计时间：[时间估算]
### 所需资源：[工具或材料]`;
const DEFAULT_MODELS = ['openai/gpt-4.1-mini', 'openai/gpt-4o-mini', 'anthropic/claude-sonnet-4', 'google/gemini-2.5-flash', 'deepseek/deepseek-chat-v3.1', 'qwen/qwen3-coder'];
type Setting = { key: string; value: string };

export default function AdminSettingsPage() {
  const [apiKey, setApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [systemPrompt, setSystemPrompt] = useState('');
  const [model, setModel] = useState('');
  const [models, setModels] = useState<string[]>([]);
  const [newModel, setNewModel] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error'>('success');
  const { status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === 'unauthenticated') { router.push('/auth/signin'); return; }
    if (status !== 'authenticated') return;
    let active = true;
    fetch('/api/settings').then(async (res) => { if (!res.ok) throw new Error('读取设置失败'); return res.json(); }).then((settings: Setting[]) => {
      if (!active) return;
      setApiKey(settings.find((s) => s.key === 'OPENROUTER_API_KEY')?.value || '');
      setSystemPrompt(settings.find((s) => s.key === 'SYSTEM_PROMPT')?.value || DEFAULT_SYSTEM_PROMPT);
      const activeModel = settings.find((s) => s.key === 'OPENROUTER_MODEL')?.value || DEFAULT_MODELS[0];
      let configured: string[] = [];
      try { configured = JSON.parse(settings.find((s) => s.key === 'OPENROUTER_MODELS')?.value || '[]'); } catch { configured = []; }
      const list = Array.isArray(configured) ? configured.filter((x): x is string => typeof x === 'string' && !!x.trim()) : [];
      setModels(Array.from(new Set([...(list.length ? list : DEFAULT_MODELS), activeModel])));
      setModel(activeModel);
    }).catch(() => { if (active) { setMessageType('error'); setMessage('无法读取设置，请刷新页面重试。'); } }).finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [status, router]);

  const saveSettings = async (items: Setting[], label: string, key: string) => {
    setSaving(key); setMessage('');
    try {
      const res = await fetch('/api/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(items) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || '保存失败，请重试。');
      setMessageType('success'); setMessage(`${label}已保存`);
    } catch (error) { setMessageType('error'); setMessage(error instanceof Error ? error.message : '保存失败，请重试。'); }
    finally { setSaving(null); }
  };

  const addModel = () => { const value = newModel.trim(); if (!value || models.includes(value)) return; setModels((prev) => [...prev, value]); setModel(value); setNewModel(''); };
  const editModel = (index: number, value: string) => { setModels((prev) => prev.map((item, i) => i === index ? value : item)); if (models[index] === model) setModel(value); };
  const removeModel = (index: number) => { const removed = models[index]; const next = models.filter((_, i) => i !== index); setModels(next); if (removed === model) setModel(next[0] || ''); };
  const saveModels = () => saveSettings([{ key: 'OPENROUTER_MODELS', value: JSON.stringify(models.map((x) => x.trim()).filter(Boolean)) }, { key: 'OPENROUTER_MODEL', value: model }], '模型设置', 'models');

  if (status === 'loading' || isLoading) return <div className="flex min-h-72 items-center justify-center" role="status" aria-label="正在加载设置"><Loader2 className="h-8 w-8 animate-spin text-indigo-600" /></div>;
  if (status === 'unauthenticated') return null;

  const input = 'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100';
  const button = 'inline-flex min-h-11 items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-50';
  return <main className="mx-auto max-w-5xl space-y-7 pb-12">
    <header className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-900 px-6 py-8 text-white shadow-xl sm:px-10 sm:py-10"><div className="relative z-10"><p className="mb-3 text-xs font-bold uppercase tracking-[0.24em] text-indigo-200">INSPIRE SPACE · CONTROL ROOM</p><h1 className="text-3xl font-bold tracking-tight sm:text-4xl">AI 设置</h1><p className="mt-3 max-w-xl text-sm leading-6 text-indigo-100 sm:text-base">配置模型连接与灵感生成方式。修改后保存即可用于后续请求。</p></div><div className="pointer-events-none absolute -right-8 -top-16 h-64 w-64 rounded-full border-[32px] border-white/5"/><Sparkles className="absolute bottom-7 right-10 h-12 w-12 text-violet-200/80"/></header>

    <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm"><div className="flex items-start gap-4 border-b border-slate-100 px-5 py-5 sm:px-8"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700"><KeyRound className="h-5 w-5"/></div><div><h2 className="text-lg font-bold text-slate-900">API 连接</h2><p className="mt-1 text-sm text-slate-500">管理 OpenRouter 凭据和当前使用的模型。</p></div></div><div className="grid gap-8 p-5 sm:p-8 lg:grid-cols-[0.9fr_1.1fr]">
      <div className="space-y-4"><div><label htmlFor="api-key" className="mb-2 block text-sm font-semibold text-slate-700">OpenRouter API Key</label><div className="relative"><input id="api-key" type={showApiKey ? 'text' : 'password'} autoComplete="off" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="sk-or-v1-…" className={`${input} pr-14 font-mono text-sm`}/><button type="button" aria-label={showApiKey ? '隐藏 API Key' : '显示 API Key'} onClick={() => setShowApiKey((v) => !v)} className="absolute inset-y-1 right-1 grid w-11 place-items-center rounded-lg text-slate-500 hover:bg-slate-100">{showApiKey ? <EyeOff className="h-5 w-5"/> : <Eye className="h-5 w-5"/>}</button></div><p className="mt-2 text-xs leading-5 text-slate-500">密钥保存在服务端设置中。建议不要在共享屏幕时显示。</p></div><button onClick={() => void saveSettings([{ key: 'OPENROUTER_API_KEY', value: apiKey.trim() }], 'API Key', 'api')} disabled={saving !== null || !apiKey.trim()} className={`${button} w-full`}>{saving === 'api' && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}{saving === 'api' ? '正在保存…' : '保存 API Key'}</button>
      </div>
      <div className="space-y-4 rounded-2xl bg-slate-50 p-4 sm:p-5"><div><label htmlFor="active-model" className="mb-2 block text-sm font-semibold text-slate-700">当前启用模型</label><select id="active-model" value={model} onChange={(e) => setModel(e.target.value)} className={input}>{models.map((item, i) => <option key={`${i}-${item}`} value={item}>{item}</option>)}</select><p className="mt-2 text-xs text-slate-500">模型 ID 来自下方列表。切换后保存模型设置即可生效。</p></div><div className="flex gap-2"><input aria-label="新增模型 ID" value={newModel} onChange={(e) => setNewModel(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addModel(); } }} placeholder="provider/model-name" className={input}/><button type="button" onClick={addModel} disabled={!newModel.trim() || models.includes(newModel.trim())} className={`${button} shrink-0 px-4`}><Plus className="mr-1 h-4 w-4"/>添加</button></div><div className="space-y-2">{models.map((item, index) => <div key={`${index}-${item}`} className={`flex items-center gap-2 rounded-xl border p-2 ${item === model ? 'border-indigo-200 bg-white ring-2 ring-indigo-50' : 'border-slate-200 bg-white'}`}><input aria-label={`编辑模型 ${item}`} value={item} onChange={(e) => editModel(index, e.target.value)} className="min-w-0 flex-1 rounded-lg border-0 bg-transparent px-2 py-2 font-mono text-xs text-slate-700 outline-none focus:ring-2 focus:ring-indigo-100"/><span className="hidden shrink-0 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 sm:inline">{item === model ? '当前使用' : '已配置'}</span><button type="button" onClick={() => removeModel(index)} aria-label={`删除模型 ${item}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"><X className="h-4 w-4"/></button></div>)}</div><button onClick={() => void saveModels()} disabled={saving !== null || !model} className={`${button} w-full`}>{saving === 'models' && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}{saving === 'models' ? '正在保存…' : '保存模型设置'}</button></div>
    </div></section>

    <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm"><div className="flex items-start gap-4 border-b border-slate-100 px-5 py-5 sm:px-8"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-violet-50 text-violet-700"><Sparkles className="h-5 w-5"/></div><div><h2 className="text-lg font-bold text-slate-900">生成风格</h2><p className="mt-1 text-sm text-slate-500">通过系统提示词定义 AI 如何整理灵感。</p></div></div><div className="space-y-4 p-5 sm:p-8"><div className="flex flex-wrap items-end justify-between gap-2"><label htmlFor="system-prompt" className="text-sm font-semibold text-slate-700">系统提示词</label><span className="text-xs text-slate-400">{systemPrompt.length.toLocaleString()} 字符</span></div><textarea id="system-prompt" value={systemPrompt} onChange={(e) => setSystemPrompt(e.target.value)} rows={14} placeholder="写下希望 AI 遵循的规则和输出格式…" className={`${input} min-h-72 resize-y font-mono text-sm leading-6`}/><div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between"><button type="button" onClick={() => setSystemPrompt(DEFAULT_SYSTEM_PROMPT)} className="min-h-11 rounded-xl px-4 text-sm font-medium text-slate-600 transition hover:bg-slate-100">恢复默认提示词</button><button onClick={() => void saveSettings([{ key: 'SYSTEM_PROMPT', value: systemPrompt }], '系统提示词', 'prompt')} disabled={saving !== null || !systemPrompt.trim()} className={button}>{saving === 'prompt' && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}{saving === 'prompt' ? '正在保存…' : '保存系统提示词'}</button></div></div></section>

    {message && <div role={messageType === 'error' ? 'alert' : 'status'} className={`sticky bottom-4 mx-auto max-w-xl rounded-2xl border px-5 py-4 text-center text-sm font-medium shadow-lg ${messageType === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-200 bg-rose-50 text-rose-800'}`}>{message}</div>}
  </main>;
}
