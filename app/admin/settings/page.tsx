'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, KeyRound, Loader2, Plus, Sparkles, X } from 'lucide-react';
import DEFAULT_SYSTEM_PROMPT, { isLegacyDefaultSystemPrompt } from '@/lib/default-system-prompt';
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
      const savedPrompt = settings.find((s) => s.key === 'SYSTEM_PROMPT')?.value || '';
      const effectivePrompt = !savedPrompt || isLegacyDefaultSystemPrompt(savedPrompt) ? DEFAULT_SYSTEM_PROMPT : savedPrompt;
      setSystemPrompt(effectivePrompt);
      if (savedPrompt && isLegacyDefaultSystemPrompt(savedPrompt)) {
        void fetch('/api/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify([{ key: 'SYSTEM_PROMPT', value: DEFAULT_SYSTEM_PROMPT }]) });
      }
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

  const input = 'w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100';
  const button = 'inline-flex min-h-10 items-center justify-center rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';
  const panel = 'rounded-lg border border-slate-200 bg-white';
  return <main className="mx-auto max-w-3xl space-y-6 pb-10 text-slate-900">
    <header className="border-b border-slate-200 pb-5"><h1 className="text-2xl font-semibold tracking-tight">设置</h1><p className="mt-1.5 text-sm text-slate-600">管理 AI 服务连接、模型和生成规则。</p></header>

    <section className={panel} aria-labelledby="api-settings-heading"><div className="border-b border-slate-200 px-5 py-4"><h2 id="api-settings-heading" className="text-base font-semibold">API 连接</h2><p className="mt-1 text-sm text-slate-600">配置 OpenRouter 凭据。</p></div><div className="space-y-3 p-5"><label htmlFor="api-key" className="block text-sm font-medium">OpenRouter API Key</label><div className="flex flex-col gap-3 sm:flex-row"><div className="relative flex-1"><input id="api-key" type={showApiKey ? 'text' : 'password'} autoComplete="off" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="sk-or-v1-…" className={`${input} pr-11 font-mono`}/><button type="button" aria-label={showApiKey ? '隐藏 API Key' : '显示 API Key'} onClick={() => setShowApiKey((v) => !v)} className="absolute inset-y-0 right-0 grid w-10 place-items-center text-slate-500 hover:text-slate-900">{showApiKey ? <EyeOff className="h-4 w-4"/> : <Eye className="h-4 w-4"/>}</button></div><button onClick={() => void saveSettings([{ key: 'OPENROUTER_API_KEY', value: apiKey.trim() }], 'API Key', 'api')} disabled={saving !== null || !apiKey.trim()} className={button}>{saving === 'api' && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}{saving === 'api' ? '保存中…' : '保存 API Key'}</button></div><p className="text-xs text-slate-500">密钥保存于服务端，不会公开显示。</p></div></section>

    <section className={panel} aria-labelledby="model-settings-heading"><div className="border-b border-slate-200 px-5 py-4"><h2 id="model-settings-heading" className="text-base font-semibold">模型</h2><p className="mt-1 text-sm text-slate-600">维护模型列表并选择当前用于 AI 请求的模型。</p></div><div className="space-y-5 p-5"><div className="max-w-xl"><label htmlFor="active-model" className="mb-1.5 block text-sm font-medium">当前模型</label><select id="active-model" value={model} onChange={(e) => setModel(e.target.value)} className={input}>{models.map((item, i) => <option key={`${i}-${item}`} value={item}>{item}</option>)}</select></div><div><label htmlFor="new-model" className="mb-1.5 block text-sm font-medium">添加模型</label><div className="flex gap-2"><input id="new-model" value={newModel} onChange={(e) => setNewModel(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addModel(); } }} placeholder="provider/model-name" className={input}/><button type="button" onClick={addModel} disabled={!newModel.trim() || models.includes(newModel.trim())} className={`${button} shrink-0`}><Plus className="mr-1 h-4 w-4"/>添加</button></div></div><div className="divide-y divide-slate-200 border-y border-slate-200">{models.map((item, index) => <div key={`${index}-${item}`} className="flex items-center gap-2 py-2.5"><input aria-label={`编辑模型 ${item}`} value={item} onChange={(e) => editModel(index, e.target.value)} className="min-w-0 flex-1 rounded border border-transparent bg-transparent px-2 py-2 font-mono text-sm outline-none focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"/><span className={`w-20 shrink-0 text-center text-xs ${item === model ? 'font-medium text-blue-700' : 'text-slate-400'}`}>{item === model ? '当前使用' : ''}</span><button type="button" onClick={() => removeModel(index)} aria-label={`删除模型 ${item}`} className="inline-flex h-9 items-center gap-1 rounded px-2 text-sm text-slate-500 hover:bg-red-50 hover:text-red-700"><X className="h-4 w-4"/><span>删除</span></button></div>)}</div><div className="flex justify-end"><button onClick={() => void saveModels()} disabled={saving !== null || !model} className={button}>{saving === 'models' && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}{saving === 'models' ? '保存中…' : '保存模型设置'}</button></div></div></section>

    <section className={panel} aria-labelledby="prompt-settings-heading"><div className="border-b border-slate-200 px-5 py-4"><h2 id="prompt-settings-heading" className="text-base font-semibold">系统提示词</h2><p className="mt-1 text-sm text-slate-600">定义 AI 生成方案时遵循的规则和输出格式。</p></div><div className="space-y-3 p-5"><div className="flex items-center justify-between gap-3"><label htmlFor="system-prompt" className="text-sm font-medium">提示词内容</label><span className="text-xs tabular-nums text-slate-500">{systemPrompt.length.toLocaleString()} 字符</span></div><textarea id="system-prompt" value={systemPrompt} onChange={(e) => setSystemPrompt(e.target.value)} rows={12} placeholder="写下希望 AI 遵循的规则和输出格式…" className={`${input} min-h-64 resize-y font-mono leading-6`}/><div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between"><button type="button" onClick={() => setSystemPrompt(DEFAULT_SYSTEM_PROMPT)} className="min-h-10 rounded px-3 text-left text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900">恢复默认提示词</button><button onClick={() => void saveSettings([{ key: 'SYSTEM_PROMPT', value: systemPrompt }], '系统提示词', 'prompt')} disabled={saving !== null || !systemPrompt.trim()} className={button}>{saving === 'prompt' && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}{saving === 'prompt' ? '保存中…' : '保存系统提示词'}</button></div></div></section>

    {message && <div role={messageType === 'error' ? 'alert' : 'status'} className={`rounded-md border px-4 py-3 text-sm ${messageType === 'success' ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-800'}`}>{message}</div>}
  </main>;
}
