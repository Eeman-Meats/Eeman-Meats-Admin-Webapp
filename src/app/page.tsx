'use client';

import { motion } from 'framer-motion';
import { ArrowUpRight, ClipboardList, Package, ShoppingCart, TrendingUp } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { logout } from '@/lib/api';

const stats = [
  { label: "Today's orders", value: '—', icon: ShoppingCart },
  { label: 'Tomorrow delivery', value: '—', icon: ClipboardList },
  { label: 'Active products', value: '—', icon: Package },
  { label: 'Today revenue', value: '—', icon: TrendingUp },
];

export default function Home() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  useEffect(() => { if (!window.localStorage.getItem('eeman_admin_token')) router.replace('/login'); else setReady(true); }, [router]);
  if (!ready) return <main className="flex min-h-screen items-center justify-center text-sm text-slate-500">Loading admin session…</main>;
  return (
    <main className="min-h-screen p-6 md:p-10">
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 flex items-center justify-between">
          <div>
            <p className="mb-2 text-sm font-bold uppercase tracking-[0.22em] text-cyan-600">Eeman Meats</p>
            <h1 className="text-3xl font-black tracking-tight md:text-4xl">Operations dashboard</h1>
            <p className="mt-2 text-sm text-slate-500">The shared backend dashboard foundation is ready.</p>
          </div><button onClick={() => { logout(); router.replace('/login'); }} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-600 hover:border-cyan-400">Sign out</button>
          <div className="hidden rounded-2xl bg-white px-4 py-3 text-right shadow-sm md:block">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">System</p>
            <p className="mt-1 flex items-center gap-2 text-sm font-bold text-emerald-600"><span className="h-2 w-2 rounded-full bg-emerald-500" /> API connected</p>
          </div>
        </header>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <motion.div key={stat.label} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.08 }} className="rounded-3xl border border-white bg-white p-5 shadow-sm">
                <div className="mb-8 flex items-center justify-between"><div className="rounded-2xl bg-cyan-50 p-3 text-cyan-600"><Icon size={20} /></div><ArrowUpRight size={17} className="text-slate-300" /></div>
                <p className="text-sm font-medium text-slate-500">{stat.label}</p><p className="mt-1 text-3xl font-black">{stat.value}</p>
              </motion.div>
            );
          })}
        </section>

        <section className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
          <div className="rounded-3xl bg-white p-6 shadow-sm"><h2 className="text-lg font-black">Recent orders</h2><p className="mt-2 text-sm text-slate-500">Order data will load here from the Eeman backend.</p><div className="mt-8 rounded-2xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-400">No orders loaded yet</div></div>
          <div className="rounded-3xl bg-slate-900 p-6 text-white shadow-sm"><h2 className="text-lg font-black">Offal stock</h2><p className="mt-2 text-sm text-slate-300">Daily piece inventory snapshot</p><div className="mt-8 rounded-2xl border border-white/10 p-10 text-center text-sm text-slate-400">Stock data will load here</div></div>
        </section>
      </div>
    </main>
  );
}
