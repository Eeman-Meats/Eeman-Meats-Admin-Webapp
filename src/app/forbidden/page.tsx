'use client';

import { ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { clearSession } from '@/lib/api';

export default function ForbiddenPage() {
  return <main className="flex min-h-screen items-center justify-center p-6"><section className="w-full max-w-md rounded-[2rem] bg-white p-8 text-center shadow-xl"><div className="mx-auto mb-5 inline-flex rounded-2xl bg-red-50 p-3 text-red-600"><ShieldAlert size={26} /></div><h1 className="text-2xl font-black">Admin access required</h1><p className="mt-3 text-sm leading-6 text-slate-500">This account is not authorized to access the Eeman Meats admin panel.</p><button onClick={clearSession} className="mt-6 rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white hover:bg-cyan-700">Clear session</button><Link href="/login" className="mt-4 block text-sm font-bold text-cyan-700">Return to sign in</Link></section></main>;
}
