"use client";

import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  ClipboardList,
  Package,
  ShoppingCart,
  TrendingUp,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  Area,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AdminShell } from "@/components/admin-shell";
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/ui";
import { dashboard, getStoredToken, health } from "@/lib/api";

const money = (paise: number) =>
  `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
const colors = ["#00a8c8", "#2563eb", "#8b5cf6", "#f59e0b", "#f97316", "#10b981", "#ef4444"];
const labelStatus = (status: string) => status.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function Home() {
  const reducedMotion = useReducedMotion();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const status = useQuery({
    queryKey: ["health"],
    queryFn: health,
    enabled: ready,
    refetchInterval: 30000,
  });
  const data = useQuery({
    queryKey: ["dashboard", from, to],
    queryFn: () => dashboard(from || undefined, to || undefined),
    enabled: ready,
    refetchInterval: 30000,
  });
  useEffect(() => {
    if (!getStoredToken()) {
      router.replace("/login");
      return;
    }
    const timer = window.setTimeout(() => setReady(true), 0);
    return () => window.clearTimeout(timer);
  }, [router]);
  const summary = data.data?.summary;
  const cards = useMemo(
    () =>
      summary
        ? [
            {
              label: "Today's orders",
              value: summary.todayOrders,
              icon: ShoppingCart,
            },
            {
              label: "Tomorrow delivery",
              value: summary.tomorrowRegularOrders,
              icon: ClipboardList,
            },
            {
              label: "Today offal orders",
              value: summary.todayOffalOrders,
              icon: Package,
            },
            {
              label: "Order value",
              value: money(summary.revenuePaise),
              icon: TrendingUp,
            },
            {
              label: "Pending orders",
              value: summary.pendingOrders,
              icon: ClipboardList,
            },
            {
              label: "Low-stock products",
              value: summary.lowStockProducts,
              icon: Package,
            },
          ]
        : [],
    [summary],
  );
  if (!ready) return <LoadingState label="Loading admin session…" />;
  return (
    <AdminShell>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-black uppercase tracking-[0.22em] text-cyan-600">
            Eeman Meats
          </p>
          <h1 className="text-3xl font-black tracking-tight md:text-4xl">
            Operations dashboard
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Live operations from the shared Eeman backend.
          </p>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <Badge tone={status.isError ? "red" : "green"}>
            {status.isLoading
              ? "Checking API…"
              : status.isError
                ? "API unavailable"
                : "API connected"}
          </Badge>
          <div className="flex max-w-full flex-wrap items-center gap-2 rounded-xl bg-white p-2 shadow-sm">
            <input
              aria-label="From date"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="rounded-lg border border-slate-200 px-2 py-1 text-xs"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              aria-label="To date"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="rounded-lg border border-slate-200 px-2 py-1 text-xs"
            />
          </div>
        </div>
      </header>
      {status.isError && (
        <div className="mb-5">
          <ErrorState
            message="The backend health check failed."
            onRetry={() => status.refetch()}
          />
        </div>
      )}
      {data.isError && (
        <div className="mb-5">
          <ErrorState
            message="Dashboard data could not be loaded."
            onRetry={() => data.refetch()}
          />
        </div>
      )}
      {data.isLoading ? (
        <LoadingState label="Loading dashboard data…" />
      ) : !data.data ? (
        <EmptyState
          title="No dashboard data"
          detail="Try again when the API is available."
        />
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {cards.map((stat, index) => {
              const Icon = stat.icon;
              return (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card>
                    <div className="mb-5 flex items-center justify-between">
                      <div className="rounded-2xl bg-cyan-50 p-3 text-cyan-600">
                        <Icon size={19} />
                      </div>
                      <ArrowUpRight size={16} className="text-slate-300" />
                    </div>
                    <p className="text-sm font-medium text-slate-500">
                      {stat.label}
                    </p>
                    <p className="mt-1 text-3xl font-black">{stat.value}</p>
                  </Card>
                </motion.div>
              );
            })}
          </section>
          <section className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
            <Card>
              <h2 className="text-lg font-black">Sales trend</h2>
              <p className="mb-5 text-xs text-slate-500">Orders and order value by day · excludes cancelled orders</p>
              {data.data.salesTrend.length ? (
                <div className="h-72" aria-label="Daily orders and order value chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart accessibilityLayer data={data.data.salesTrend} margin={{ top: 10, right: 5, left: 0, bottom: 0 }}>
                      <defs><linearGradient id="orderValueGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#00a8c8" stopOpacity={0.28} /><stop offset="100%" stopColor="#00a8c8" stopOpacity={0.01} /></linearGradient></defs>
                      <CartesianGrid vertical={false} strokeDasharray="3 5" stroke="#e2e8f0" />
                      <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#64748b" }} tickLine={false} axisLine={false} minTickGap={22} />
                      <YAxis yAxisId="orders" allowDecimals={false} width={35} tick={{ fontSize: 10, fill: "#64748b" }} tickLine={false} axisLine={false} />
                      <YAxis yAxisId="value" orientation="right" width={58} tickFormatter={(value) => `₹${(value / 100).toLocaleString("en-IN", { notation: "compact", maximumFractionDigits: 1 })}`} tick={{ fontSize: 10, fill: "#64748b" }} tickLine={false} axisLine={false} />
                      <Tooltip
                        formatter={(value, name) => name === "Order value" ? money(Number(value)) : Number(value)}
                        contentStyle={{ borderRadius: 14, border: "1px solid #e2e8f0", boxShadow: "0 12px 30px #0f172a18" }}
                      />
                      <Area yAxisId="value" type="monotone" dataKey="revenuePaise" name="Order value" stroke="#00a8c8" fill="url(#orderValueGradient)" strokeWidth={3} isAnimationActive={!reducedMotion} animationDuration={700} />
                      <Line yAxisId="orders" type="monotone" dataKey="orders" name="Orders" stroke="#6366f1" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} isAnimationActive={!reducedMotion} animationDuration={700} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState title="No sales in this range" />
              )}
              <div className="mt-3 flex flex-wrap gap-5 text-xs font-semibold text-slate-500"><span><span className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-cyan-500" />Order value (right axis)</span><span><span className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-indigo-500" />Orders (left axis)</span></div>
            </Card>
            <Card>
              <h2 className="text-lg font-black">Order status</h2>
              <p className="mb-3 text-xs text-slate-500">Order distribution in the selected period</p>
              {Object.values(data.data.statusCounts).some((count) => count > 0) ? <><div className="h-56" aria-label="Order status distribution chart">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart accessibilityLayer>
                    <Pie
                      data={Object.entries(data.data.statusCounts).map(([key, value], index) => ({ key, name: labelStatus(key), value, color: colors[index % colors.length] })).filter((item) => item.value > 0)}
                      dataKey="value"
                      nameKey="name"
                      innerRadius="60%"
                      outerRadius="86%"
                      paddingAngle={3}
                      isAnimationActive={!reducedMotion}
                      animationDuration={700}
                    >
                      {Object.entries(data.data.statusCounts).map(([key, value], i) => value > 0 ? <Cell key={key} fill={colors[i % colors.length]} stroke="white" strokeWidth={2} /> : null)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div><ul className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">{Object.entries(data.data.statusCounts).map(([key, value], index) => value > 0 && <li key={key} className="flex items-center gap-2 text-slate-600"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: colors[index % colors.length] }} /><span>{labelStatus(key)}: <strong>{value}</strong></span></li>)}</ul></> : <EmptyState title="No orders in this range" />}
            </Card>
          </section>
          <section className="mt-6 grid gap-6 xl:grid-cols-[1fr_1fr]">
            <Card>
              <h2 className="text-lg font-black">Category sales</h2>
              <p className="mb-5 text-xs text-slate-500">Product value by category · excludes delivery fees and cancelled orders</p>
              {data.data.categoryTotals.length ? (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart accessibilityLayer data={[...data.data.categoryTotals].sort((a, b) => b.revenuePaise - a.revenuePaise)} layout="vertical" margin={{ left: 5, right: 12 }}>
                      <CartesianGrid horizontal={false} strokeDasharray="3 5" stroke="#e2e8f0" />
                      <XAxis type="number" tickFormatter={(value) => `₹${(value / 100).toLocaleString("en-IN", { notation: "compact", maximumFractionDigits: 1 })}`} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                      <YAxis type="category" dataKey="category" width={78} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                      <Tooltip formatter={(value) => money(Number(value))} />
                      <Bar
                        dataKey="revenuePaise"
                        name="Product value"
                        fill="#00a8c8"
                        radius={[0, 7, 7, 0]}
                        barSize={22}
                        isAnimationActive={!reducedMotion}
                        animationDuration={700}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState title="No category sales" />
              )}
            </Card>
            <Card>
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-lg font-black">Offal stock snapshot</h2>
                <Badge tone="orange">Today</Badge>
              </div>
              {data.data.offalStock.length ? (
                <div className="space-y-3">
                  {data.data.offalStock.slice(0, 5).map((item) => (
                    <div
                      key={item.productId}
                      className="flex items-center justify-between gap-4 text-sm"
                    >
                      <span className="truncate font-bold">{item.name}</span>
                      <span
                        className={
                          item.remaining <= 10
                            ? "font-black text-orange-600"
                            : "font-bold text-emerald-600"
                        }
                      >
                        {item.remaining} left
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No offal stock uploaded"
                  detail="Stock will appear after the admin uploads today’s quantities."
                />
              )}
            </Card>
          </section>
          <section className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
            <Card>
              <h2 className="mb-5 text-lg font-black">Recent orders</h2>
              {data.data.recentOrders.length ? (
                <div role="region" aria-label="Recent orders table, scroll horizontally" tabIndex={0} className="overflow-x-auto">
                  <table className="w-full min-w-[650px] text-left text-sm">
                    <thead className="text-xs uppercase text-slate-400">
                      <tr>
                        <th className="pb-3">Order</th>
                        <th className="pb-3">Type</th>
                        <th className="pb-3">Status</th>
                        <th className="pb-3">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.data.recentOrders.map((order) => (
                        <tr key={order.id}>
                          <td className="py-3 font-bold">
                            #{order.id.slice(0, 8)}
                          </td>
                          <td className="py-3">{order.kind}</td>
                          <td className="py-3">
                            <Badge
                              tone={
                                order.status === "DELIVERED"
                                  ? "green"
                                  : order.status === "CANCELLED"
                                    ? "red"
                                    : "orange"
                              }
                            >
                              {order.status}
                            </Badge>
                          </td>
                          <td className="py-3 font-bold">
                            {money(order.totalPaise)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState title="No recent orders" />
              )}
            </Card>
            <Card>
              <h2 className="mb-5 text-lg font-black">Quick actions</h2>
              <div className="grid gap-3">
                <button
                  onClick={() => router.push("/products")}
                  className="rounded-2xl bg-cyan-50 px-4 py-3 text-left text-sm font-bold text-cyan-800 hover:bg-cyan-100"
                >
                  Manage products →
                </button>
                <button
                  onClick={() => router.push("/offal-stock")}
                  className="rounded-2xl bg-orange-50 px-4 py-3 text-left text-sm font-bold text-orange-800 hover:bg-orange-100"
                >
                  Update offal stock →
                </button>
                <button
                  onClick={() => router.push("/orders")}
                  className="rounded-2xl bg-slate-100 px-4 py-3 text-left text-sm font-bold text-slate-800 hover:bg-slate-200"
                >
                  Open orders →
                </button>
              </div>
            </Card>
          </section>
        </>
      )}
    </AdminShell>
  );
}
