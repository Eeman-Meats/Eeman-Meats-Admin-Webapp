"use client";

import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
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
  CartesianGrid,
  Cell,
  Line,
  LineChart,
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
const colors = ["#00cfe8", "#102a43", "#f59e0b", "#10b981"];

export default function Home() {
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
              label: "Revenue",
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
              <h2 className="mb-5 text-lg font-black">Sales trend</h2>
              {data.data.salesTrend.length ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.data.salesTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip
                        formatter={(value, name) =>
                          name === "revenuePaise" ? money(Number(value)) : value
                        }
                      />
                      <Line
                        type="monotone"
                        dataKey="orders"
                        stroke="#00aeca"
                        strokeWidth={3}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState title="No sales in this range" />
              )}
            </Card>
            <Card>
              <h2 className="mb-5 text-lg font-black">Order status</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={Object.entries(data.data.statusCounts).map(
                        ([name, value]) => ({ name, value }),
                      )}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={4}
                    >
                      {Object.keys(data.data.statusCounts).map((key, i) => (
                        <Cell key={key} fill={colors[i % colors.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </section>
          <section className="mt-6 grid gap-6 xl:grid-cols-[1fr_1fr]">
            <Card>
              <h2 className="mb-5 text-lg font-black">Category sales</h2>
              {data.data.categoryTotals.length ? (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.data.categoryTotals}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(value) => money(Number(value))} />
                      <Bar
                        dataKey="revenuePaise"
                        fill="#00cfe8"
                        radius={[7, 7, 0, 0]}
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
