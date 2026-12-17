'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function SignInPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setIsSubmitting(true);
    try {
      const result = await signIn('credentials', { redirect: false, email, password });
      if (result?.error) setError('邮箱或密码不正确，请重试。');
      else if (result?.ok) { router.push('/'); router.refresh(); }
      else setError('登录暂时未能完成，请稍后重试。');
    } catch {
      setError('网络错误，请稍后重试。');
    } finally { setIsSubmitting(false); }
  };

  return <div className="flex min-h-screen items-center justify-center"><div className="w-full max-w-md space-y-6 rounded-lg bg-white p-8 shadow-md">
    <h1 className="text-center text-2xl font-bold">登录灵感空间</h1>
    <p className="text-center text-sm text-gray-600">继续整理灵感，把想法一步步变成行动。</p>
    <form onSubmit={handleSubmit} className="space-y-5" aria-busy={isSubmitting}>
      <div><label htmlFor="email" className="mb-2 block text-sm font-medium text-gray-700">邮箱</label><input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required className="w-full rounded-md border border-gray-300 px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" /></div>
      <div><label htmlFor="password" className="mb-2 block text-sm font-medium text-gray-700">密码</label><input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required className="w-full rounded-md border border-gray-300 px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" /></div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button type="submit" disabled={isSubmitting} className="w-full rounded-md bg-primary px-4 py-3 font-semibold text-white hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-60">{isSubmitting ? '正在登录…' : '登录'}</button>
    </form>
    <p className="text-center text-sm text-gray-600">还没有账户？ <Link href="/auth/signup" className="font-medium text-primary hover:underline">免费注册</Link></p>
  </div></div>;
}
