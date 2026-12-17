'use client';

import { useState } from 'react';
import { Loader2, Sparkles, Check, RefreshCw } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface IdeaInputProps {
  onIdeaAdded: () => void;
  implementationPlan: string;
  implementationModel: string;
  isGeneratingPlan: boolean;
  handleGetImplementationPlan: () => Promise<boolean>;
  inspirationForPlan: string;
  setInspirationForPlan: (value: string) => void;
}

export default function IdeaInput({ onIdeaAdded, implementationPlan, implementationModel, isGeneratingPlan, handleGetImplementationPlan, inspirationForPlan, setInspirationForPlan }: IdeaInputProps) {
  const [showSuggestion, setShowSuggestion] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const generate = async () => {
    setFeedback('');
    const success = await handleGetImplementationPlan();
    setShowSuggestion(success);
    if (!success) setFeedback('方案生成失败，请检查网络或稍后重试。');
  };

  const saveIdea = async () => {
    if (!implementationPlan.trim() || isSaving) return;
    setIsSaving(true); setFeedback('');
    try {
      const response = await fetch('/api/inspirations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: inspirationForPlan, suggestion: implementationPlan }) });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || '保存失败，请重试。灵感内容仍保留在输入框中。');
      }
      setInspirationForPlan(''); setShowSuggestion(false); onIdeaAdded();
    } catch (err) { setFeedback(err instanceof Error ? err.message : '网络连接失败，灵感内容仍保留在输入框中。'); }
    finally { setIsSaving(false); }
  };

  return <div className="mx-auto w-full max-w-4xl">
    {!showSuggestion ? <div className="space-y-4 rounded-2xl bg-white p-5 shadow-lg sm:p-6">
      <div><h2 className="mb-2 text-2xl font-bold text-gray-900">💡 记录你的灵感</h2><p className="text-gray-600">让 AI 帮你把想法拆解成可执行的行动方案。</p></div>
      <div className="space-y-4"><label htmlFor="idea-input" className="sr-only">记录你的灵感</label><textarea id="idea-input" value={inspirationForPlan} onChange={(e) => setInspirationForPlan(e.target.value)} placeholder={'写下你的灵感想法…\n例如：我想学习一门新技能、做一个副业项目，或改善生活习惯。'} aria-describedby="idea-count" maxLength={1000} className="min-h-[120px] w-full resize-y rounded-xl border border-gray-200 p-4 text-gray-900 placeholder-gray-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><span id="idea-count" className="text-sm text-gray-500">{inspirationForPlan.length}/1000 字符</span><button onClick={generate} disabled={!inspirationForPlan.trim() || isGeneratingPlan} className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-6 py-3 text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50">{isGeneratingPlan ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />AI 分析中…</> : <><Sparkles className="mr-2 h-4 w-4" />获取实施方案</>}</button></div>
      </div>
      {feedback && <p role="alert" className="text-sm text-red-700">{feedback}</p>}
    </div> : <div className="rounded-2xl bg-white p-5 shadow-lg sm:p-6">
      <div className="mb-4"><h3 className="mb-2 text-lg font-semibold">你的灵感</h3><p className="whitespace-pre-wrap break-words rounded-lg bg-gray-50 p-4 text-gray-800">{inspirationForPlan}</p></div>
      <div className="mb-6"><h3 className="mb-3 text-lg font-semibold">AI 生成的实施方案{implementationModel ? `（${implementationModel}）` : ''}</h3><div className="prose prose-sm max-w-none break-words rounded-lg border border-blue-100 bg-gradient-to-br from-blue-50 to-purple-50 p-4"><ReactMarkdown>{implementationPlan}</ReactMarkdown></div></div>
      {feedback && <p role="alert" className="mb-3 text-sm text-red-700">{feedback}</p>}
      <div className="flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap"><button onClick={saveIdea} disabled={isSaving} className="inline-flex min-h-11 items-center justify-center rounded-lg bg-green-600 px-4 py-2 text-white hover:bg-green-700 disabled:opacity-50">{isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}{isSaving ? '正在保存…' : '保存灵感与方案'}</button><button onClick={generate} disabled={isGeneratingPlan} className="inline-flex min-h-11 items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"><RefreshCw className={`mr-2 h-4 w-4 ${isGeneratingPlan ? 'animate-spin' : ''}`} />{isGeneratingPlan ? '正在重新生成…' : '重新生成'}</button><button onClick={() => { setShowSuggestion(false); setFeedback(''); }} className="min-h-11 rounded-lg bg-gray-100 px-4 py-2 text-gray-700 hover:bg-gray-200">返回编辑</button></div>
    </div>}
  </div>;
}
