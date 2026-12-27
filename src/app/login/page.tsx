'use client';

import { motion } from 'framer-motion';
import { LockKeyhole } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiError, login } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(true);

  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError(''); setBusy(true);
    try { await login(phone, password, rememberDevice); router.replace('/'); } catch (e) { if (e instanceof ApiError && e.status === 403) router.replace('/forbidden'); else setError(e instanceof Error ? e.message : 'Unable to sign in'); } finally { setBusy(false); }
  }

  return <main className="flex min-h-screen items-center justify-center p-6"><motion.form initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} onSubmit={submit} className="w-full max-w-md rounded-[2rem] bg-white p-8 shadow-xl shadow-cyan-100/50">
    <div className="mb-8"><div className="mb-5 inline-flex rounded-2xl bg-cyan-50 p-3 text-cyan-600"><LockKeyhole size={22} /></div><p className="text-xs font-black uppercase tracking-[0.24em] text-cyan-600">Eeman Meats</p><h1 className="mt-2 text-3xl font-black">Admin sign in</h1><p className="mt-2 text-sm text-slate-500">Use an administrator account to continue.</p></div>
    <label className="mb-4 block text-sm font-bold">Phone<input required value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-cyan-400" placeholder="10-digit phone number" /></label>
    <label className="mb-5 block text-sm font-bold">Password<input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-cyan-400" placeholder="Password" /></label>
    <label className="mb-5 flex items-center gap-2 text-sm font-medium text-slate-500"><input type="checkbox" checked={rememberDevice} onChange={(e) => setRememberDevice(e.target.checked)} className="h-4 w-4 accent-cyan-600" />Remember this device</label>
    {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</p>}
    <button disabled={busy} className="w-full rounded-2xl bg-slate-900 px-4 py-3 font-bold text-white transition hover:bg-cyan-700 disabled:opacity-50">{busy ? 'Signing in…' : 'Sign in'}</button>
  </motion.form></main>;
}
