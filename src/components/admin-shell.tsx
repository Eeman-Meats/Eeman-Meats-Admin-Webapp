"use client";
import {
  BarChart3,
  ClipboardList,
  LogOut,
  Package,
  Settings,
  ShoppingCart,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { logout } from "@/lib/api";

const links = [
  { label: "Overview", icon: BarChart3, href: "/" },
  { label: "Products", icon: Package, href: "/products" },
  { label: "Orders", icon: ClipboardList, href: "/orders" },
  { label: "Deliveries", icon: ClipboardList, href: "/deliveries" },
  { label: "Customers & payments", icon: ClipboardList, href: "/monitoring" },
  { label: "Reports & audit", icon: BarChart3, href: "/reports" },
  { label: "Offal stock", icon: ShoppingCart, href: "/offal-stock" },
  { label: "Settings", icon: Settings, href: "/settings" },
];
export function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const reducedMotion = useReducedMotion();
  return (
    <div className="min-h-screen lg:flex">
      <a
        href="#main-content"
        className="sr-only z-50 rounded bg-white p-3 focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to content
      </a>
      <aside className="min-w-0 border-b border-slate-200 bg-white print:hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-3 px-6 py-5">
          <div className="flex items-center gap-3">
            <Image
              src="/eeman-icon.png"
              alt=""
              width={38}
              height={38}
              className="rounded-xl object-cover"
            />
            <span className="font-black tracking-tight">Eeman Meats</span>
          </div>
          <button
            onClick={async () => {
              try { await logout(); } catch { /* The local session is cleared even if the server is offline. */ } finally { router.replace('/login'); }
            }}
            className="rounded-xl p-2 text-slate-500 hover:bg-red-50 lg:hidden"
            aria-label="Sign out"
          >
            <LogOut size={19} />
          </button>
        </div>
        <nav
          aria-label="Admin navigation"
          className="flex max-w-full gap-1 overflow-x-auto px-3 pb-4 lg:flex-1 lg:flex-col lg:overflow-visible lg:px-4 lg:pt-6"
        >
          {links.map(({ label, icon: Icon, href }) => {
            const active =
              pathname === href ||
              (href !== "/" && pathname.startsWith(`${href}/`));
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-bold transition ${active ? "bg-cyan-50 text-cyan-700" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"}`}
              >
                <Icon size={18} aria-hidden="true" />
                {label}
              </Link>
            );
          })}
        </nav>
        <button
          onClick={async () => {
            try { await logout(); } catch { /* The local session is cleared even if the server is offline. */ } finally { router.replace('/login'); }
          }}
          className="m-4 hidden items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-500 hover:bg-red-50 hover:text-red-600 lg:flex"
        >
          <LogOut size={18} />
          Sign out
        </button>
      </aside>
      <main
        id="main-content"
        tabIndex={-1}
        className="min-w-0 w-full lg:pl-64 print:pl-0"
      >
        <motion.div
          key={pathname}
          initial={reducedMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.18 }}
          className="mx-auto min-w-0 max-w-7xl p-5 md:p-8 print:p-0"
        >
          {children}
        </motion.div>
      </main>
    </div>
  );
}
