'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { signIn } from 'next-auth/react';

export default function SignUpPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      if (!response.ok) {
        const data = await response.json();
        setError(data.error || '注册失败，请重试。');
        return;
      }
      const result = await signIn('credentials', { redirect: false, email, password });
      if (result?.ok) {
        router.push('/');
        router.refresh();
      } else {
        setError('注册成功，但自动登录失败，请手动登录。');
      }
    } catch {
      setError('网络错误，请稍后重试。');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="w-full max-w-md space-y-6 rounded-lg bg-white p-8 shadow-md">
        <h1 className="text-center text-2xl font-bold">创建灵感空间账户</h1>
        <p className="text-center text-sm text-gray-600">从记录一个想法开始，逐步把它变成行动。</p>
        <form onSubmit={handleSubmit} className="space-y-5" aria-busy={isSubmitting}>
          <div><label htmlFor="name" className="mb-2 block text-sm font-medium text-gray-700">昵称</label><input id="name" type="text" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required className="w-full rounded-md border border-gray-300 px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" /></div>
          <div><label htmlFor="email" className="mb-2 block text-sm font-medium text-gray-700">邮箱</label><input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required className="w-full rounded-md border border-gray-300 px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" /></div>
          <div><label htmlFor="password" className="mb-2 block text-sm font-medium text-gray-700">密码</label><input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" minLength={8} required className="w-full rounded-md border border-gray-300 px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" /><p className="mt-1 text-xs text-gray-500">至少 8 个字符</p></div>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <button type="submit" disabled={isSubmitting} className="w-full rounded-md bg-primary px-4 py-3 font-semibold text-white hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-60">{isSubmitting ? '正在创建账户…' : '免费创建账户'}</button>
        </form>
        <p className="text-center text-sm text-gray-600">已有账户？ <Link href="/auth/signin" className="font-medium text-primary hover:underline">直接登录</Link></p>
      </div>
    </div>
  );
}
