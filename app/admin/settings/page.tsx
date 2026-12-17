'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Loader2, Eye, EyeOff, Plus, X } from 'lucide-react';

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

const SUGGESTED_MODELS = ['openai/gpt-4.1-mini', 'openai/gpt-4o-mini', 'anthropic/claude-sonnet-4', 'google/gemini-2.5-flash', 'deepseek/deepseek-chat-v3.1', 'qwen/qwen3-coder'];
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
    fetch('/api/settings').then(async (res) => {
      if (!res.ok) throw new Error('读取设置失败');
      return res.json();
    }).then((settings: Setting[]) => {
      if (!active) return;
      setApiKey(settings.find((s) => s.key === 'OPENROUTER_API_KEY')?.value || '');
      setSystemPrompt(settings.find((s) => s.key === 'SYSTEM_PROMPT')?.value || DEFAULT_SYSTEM_PROMPT);
      const savedModels = settings.find((s) => s.key === 'OPENROUTER_MODELS')?.value;
      let configuredModels: string[] = [];
      try { configuredModels = savedModels ? JSON.parse(savedModels) : []; } catch { configuredModels = []; }
      const activeModel = settings.find((s) => s.key === 'OPENROUTER_MODEL')?.value || SUGGESTED_MODELS[0];
      setModel(activeModel);
      const activeModels = Array.isArray(configuredModels) ? configuredModels.filter((item) => typeof item === 'string' && item.trim()) : [];
      setModels(Array.from(new Set([...(activeModels.length ? activeModels : SUGGESTED_MODELS), activeModel])));
    }).catch(() => { if (active) { setMessageType('error'); setMessage('读取设置失败，请刷新页面重试。'); } }).finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [status, router]);

  const saveSetting = async (key: string, value: string, label: string) => {
    setSaving(key); setMessage('');
    try {
      const response = await fetch('/api/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify([{ key, value }]) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || '保存失败');
      setMessageType('success'); setMessage(`${label}已保存`);
    } catch (error) { setMessageType('error'); setMessage(error instanceof Error ? error.message : '保存失败，请重试。'); }
    finally { setSaving(null); }
  };

  const addModel = () => {
    const value = newModel.trim();
    if (!value || models.includes(value)) return;
    setModels((current) => [...current, value]);
    setModel(value);
    setNewModel('');
  };

  const removeModel = (value: string) => {
    const nextModels = models.filter((item) => item !== value);
    setModels(nextModels);
    if (value === model) setModel(nextModels[0] || '');
  };

  const editModel = (oldValue: string, newValue: string) => {
    const value = newValue.trim();
    if (!value || (value !== oldValue && models.includes(value))) return;
    setModels((current) => current.map((item) => item === oldValue ? value : item));
    if (model === oldValue) setModel(value);
  };

  const saveModels = async () => {
    if (!model || !models.includes(model)) return;
    setSaving('models'); setMessage('');
    try {
      const response = await fetch('/api/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify([{ key: 'OPENROUTER_MODELS', value: JSON.stringify(models) }, { key: 'OPENROUTER_MODEL', value: model }]) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || '保存失败');
      setMessageType('success'); setMessage('模型列表和当前模型已保存');
    } catch (error) { setMessageType('error'); setMessage(error instanceof Error ? error.message : '保存失败，请重试'); }
    finally { setSaving(null); }
  };

  if (status === 'loading' || isLoading) return <div className="flex h-64 items-center justify-center" role="status" aria-label="正在加载设置"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (status === 'unauthenticated') return null;

  const inputClass = 'block w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';
  const buttonClass = 'inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 py-2 text-white hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';
  return <div className="mx-auto max-w-4xl space-y-8">
    <header className="text-center"><h1 className="mb-2 text-2xl font-bold text-gray-900 sm:text-3xl">设置</h1><p className="text-gray-600">管理 AI 服务凭据、模型和系统提示词</p></header>
    <section className="space-y-6 rounded-xl bg-white p-5 shadow-lg sm:p-8" aria-labelledby="api-settings-heading">
      <div><h2 id="api-settings-heading" className="text-xl font-semibold text-gray-900">API 设置</h2><p className="mt-1 text-sm text-gray-600">填写 OpenRouter API Key，并输入任意可用的模型 ID。</p></div>
      <div className="space-y-2"><label htmlFor="api-key" className="block text-sm font-medium text-gray-700">OpenRouter API Key</label><div className="flex gap-2"><input id="api-key" type={showApiKey ? 'text' : 'password'} autoComplete="off" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="sk-or-v1-…" className={inputClass} /><button type="button" aria-label={showApiKey ? '隐藏 API Key' : '显示 API Key'} onClick={() => setShowApiKey((v) => !v)} className="rounded-lg border px-3 text-gray-600 hover:bg-gray-50">{showApiKey ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button></div><p className="text-xs text-gray-500">密钥仅保存于服务端设置中，不会显示给未登录访客。</p><div className="flex justify-end"><button onClick={() => void saveSetting('OPENROUTER_API_KEY', apiKey.trim(), 'API Key')} disabled={saving !== null || !apiKey.trim()} className={buttonClass}>{saving === 'OPENROUTER_API_KEY' && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{saving === 'OPENROUTER_API_KEY' ? '正在保存…' : '保存 API Key'}</button></div></div>
      <div className="space-y-3"><label htmlFor="active-model" className="block text-sm font-medium text-gray-700">当前使用的模型</label><select id="active-model" value={model} onChange={(e) => setModel(e.target.value)} className={inputClass}>{models.map((item) => <option key={item} value={item}>{item}</option>)}</select><p className="text-xs text-gray-500">下方列表中的模型 ID 均可直接编辑或删除；选择当前模型后保存即可生效。</p>
        <label htmlFor="new-model" className="block text-sm font-medium text-gray-700">添加自定义模型 ID</label><div className="flex gap-2"><input id="new-model" value={newModel} onChange={(e) => setNewModel(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addModel(); } }} placeholder="例如 provider/model-name" className={inputClass} /><button type="button" onClick={addModel} disabled={!newModel.trim() || models.includes(newModel.trim())} className={buttonClass}><Plus className="mr-1 h-4 w-4" />添加</button></div>
        <ul className="space-y-2" aria-label="已配置模型">{models.map((item, index) => <li key={`${index}-${item}`} className="flex flex-col gap-2 rounded-lg border p-3 text-sm sm:flex-row sm:items-center"><input aria-label={`编辑模型 ${item}`} value={item} onChange={(e) => editModel(item, e.target.value)} className="min-w-0 flex-1 rounded-md border px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" /><span className="shrink-0 text-primary">{item === model ? '当前使用' : ''}</span><button type="button" onClick={() => removeModel(item)} aria-label={`删除模型 ${item}`} className="inline-flex min-h-9 items-center justify-center gap-1 rounded-md px-3 text-red-700 hover:bg-red-50"><X className="h-4 w-4" />删除</button></li>)}</ul>
        <div className="flex justify-end"><button onClick={() => void saveModels()} disabled={saving !== null || !model} className={buttonClass}>{saving === 'models' && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{saving === 'models' ? '正在保存…' : '保存模型设置'}</button></div></div>
    </section>
    <section className="space-y-5 rounded-xl bg-white p-5 shadow-lg sm:p-8" aria-labelledby="prompt-settings-heading"><div><h2 id="prompt-settings-heading" className="text-xl font-semibold text-gray-900">系统提示词</h2><p className="mt-1 text-sm text-gray-600">编辑 AI 生成实施方案时使用的指令。</p></div><div className="space-y-2"><label htmlFor="system-prompt" className="block text-sm font-medium text-gray-700">系统提示词内容</label><textarea id="system-prompt" value={systemPrompt} onChange={(e) => setSystemPrompt(e.target.value)} rows={14} className={`${inputClass} min-h-64 resize-y font-mono text-sm`} placeholder="输入系统提示词…" /></div><div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between"><button type="button" onClick={() => setSystemPrompt(DEFAULT_SYSTEM_PROMPT)} className="min-h-11 rounded-lg border px-4 py-2 text-gray-700 hover:bg-gray-50">恢复默认提示词</button><button onClick={() => void saveSetting('SYSTEM_PROMPT', systemPrompt, '系统提示词')} disabled={saving !== null || !systemPrompt.trim()} className={buttonClass}>{saving === 'SYSTEM_PROMPT' && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{saving === 'SYSTEM_PROMPT' ? '正在保存…' : '保存系统提示词'}</button></div></section>
    {message && <p role={messageType === 'error' ? 'alert' : 'status'} className={`rounded-lg border p-4 text-center text-sm ${messageType === 'success' ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-800'}`}>{message}</p>}
  </div>;
}
