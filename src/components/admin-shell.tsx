'use client';

import { BarChart3, ClipboardList, LogOut, Package, Settings, ShoppingCart } from 'lucide-react';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { logout } from '@/lib/api';

const links = [{ label: 'Overview', icon: BarChart3, href: '/' }, { label: 'Products', icon: Package, href: '/products' }, { label: 'Orders', icon: ClipboardList, href: '/orders' }, { label: 'Deliveries', icon: ClipboardList, href: '/deliveries' }, { label: 'Customers & payments', icon: ClipboardList, href: '/monitoring' }, { label: 'Reports & audit', icon: BarChart3, href: '/reports' }, { label: 'Offal stock', icon: ShoppingCart, href: '/offal-stock' }, { label: 'Settings', icon: Settings, href: '/settings' }];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter(); const pathname = usePathname();
  return <div className="min-h-screen lg:flex"><aside className="border-b border-slate-200 bg-white lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col lg:border-b-0 lg:border-r"><div className="flex items-center gap-3 px-6 py-5"><Image src="/eeman-icon.png" alt="Eeman Meats" width={38} height={38} className="rounded-xl object-cover" /><span className="font-black tracking-tight">Eeman Meats</span></div><nav className="flex gap-1 overflow-x-auto px-3 pb-4 lg:flex-1 lg:flex-col lg:overflow-visible lg:px-4 lg:pt-6">{links.map(({ label, icon: Icon, href }) => <button key={href} onClick={() => router.push(href)} className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-bold transition ${pathname === href ? 'bg-cyan-50 text-cyan-700' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}><Icon size={18} />{label}</button>)}</nav><button onClick={async () => { await logout(); router.replace('/login'); }} className="m-4 hidden items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-500 hover:bg-red-50 hover:text-red-600 lg:flex"><LogOut size={18} />Sign out</button></aside><div className="w-full lg:pl-64"><div className="mx-auto max-w-7xl p-5 md:p-8">{children}</div></div></div>;
}
