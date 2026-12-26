'use client';

import { motion } from 'framer-motion';
import { ArrowUpRight, ClipboardList, Package, ShoppingCart, TrendingUp } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AdminShell } from '@/components/admin-shell';
import { Badge, Card, EmptyState, ErrorState } from '@/components/ui';
import { health } from '@/lib/api';

const stats = [
  { label: "Today's orders", value: '—', icon: ShoppingCart },
  { label: 'Tomorrow delivery', value: '—', icon: ClipboardList },
  { label: 'Active products', value: '—', icon: Package },
  { label: 'Today revenue', value: '—', icon: TrendingUp },
];

export default function Home() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const status = useQuery({ queryKey: ['health'], queryFn: health, enabled: ready, refetchInterval: 30000 });
  useEffect(() => {
    if (!window.localStorage.getItem('eeman_admin_token')) { router.replace('/login'); return; }
    const timer = window.setTimeout(() => setReady(true), 0);
    return () => window.clearTimeout(timer);
  }, [router]);
  if (!ready) return <main className="flex min-h-screen items-center justify-center text-sm text-slate-500">Loading admin session…</main>;
  return (
    <AdminShell><main>
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 flex items-center justify-between">
          <div>
            <p className="mb-2 text-sm font-bold uppercase tracking-[0.22em] text-cyan-600">Eeman Meats</p>
            <h1 className="text-3xl font-black tracking-tight md:text-4xl">Operations dashboard</h1>
            <p className="mt-2 text-sm text-slate-500">The shared backend dashboard foundation is ready.</p>
          </div><div className="rounded-2xl bg-white px-4 py-3 text-right shadow-sm">{status.isLoading ? <Badge tone="slate">Checking API…</Badge> : status.isError ? <Badge tone="red">API unavailable</Badge> : <Badge tone="green">API connected</Badge>}</div>
        </header>
        {status.isError && <div className="mb-5"><ErrorState message="The backend health check failed." onRetry={() => status.refetch()} /></div>}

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
          <Card><h2 className="text-lg font-black">Recent orders</h2><p className="mt-2 text-sm text-slate-500">Order data will load here from the Eeman backend.</p><div className="mt-8"><EmptyState title="No orders loaded yet" detail="The order operations module will populate this panel." /></div></Card>
          <Card className="bg-slate-900 text-white"><h2 className="text-lg font-black">Offal stock</h2><p className="mt-2 text-sm text-slate-300">Daily piece inventory snapshot</p><div className="mt-8 rounded-2xl border border-white/10 p-10 text-center text-sm text-slate-400">Stock data will load here</div></Card>
        </section>
      </div>
    </main></AdminShell>
  );
}
