"use client";
import Link from "next/link";
import { Search } from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AdminShell } from "@/components/admin-shell";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/ui";
import { adminOrders } from "@/lib/api";
const statuses = [
  "PLACED",
  "CONFIRMED",
  "PACKING",
  "READY_FOR_DELIVERY",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
];
const money = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN")}`;
export default function OrdersPage() {
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("");
  const [status, setStatus] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [offset, setOffset] = useState(0);
  const query = useQuery({
    queryKey: [
      "admin-orders",
      search,
      kind,
      status,
      paymentMethod,
      paymentStatus,
      deliveryDate,
      offset,
    ],
    queryFn: () =>
      adminOrders({
        limit: "25",
        offset: String(offset),
        ...(search ? { search } : {}),
        ...(kind ? { kind } : {}),
        ...(status ? { status } : {}),
        ...(paymentMethod ? { paymentMethod } : {}),
        ...(paymentStatus ? { paymentStatus } : {}),
        ...(deliveryDate ? { deliveryDate } : {}),
      }),
    staleTime: 5000,
  });
  const select = (setter: (value: string) => void) => (value: string) => {
    setter(value);
    setOffset(0);
  };
  return (
    <AdminShell>
      <header className="mb-7">
        <p className="mb-2 text-xs font-black uppercase tracking-[.22em] text-cyan-600">
          Operations
        </p>
        <h1 className="text-3xl font-black">Orders</h1>
        <p className="mt-2 text-sm text-slate-500">
          Review delivery, payment, notes, and customer requests in one place.
        </p>
      </header>
      <Card>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-3 text-slate-400"
            />
            <input
              aria-label="Search by order ID or phone"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setOffset(0);
              }}
              placeholder="Order ID or phone"
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm"
            />
          </div>
          <select
            aria-label="Order type"
            value={kind}
            onChange={(e) => select(setKind)(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 text-sm"
          >
            <option value="">All types</option>
            <option value="REGULAR">Regular</option>
            <option value="OFFAL">Offal</option>
          </select>
          <select
            aria-label="Order status"
            value={status}
            onChange={(e) => select(setStatus)(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 text-sm"
          >
            <option value="">All statuses</option>
            {statuses.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <select
            aria-label="Payment method"
            value={paymentMethod}
            onChange={(e) => select(setPaymentMethod)(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 text-sm"
          >
            <option value="">All payments</option>
            <option value="CASH_ON_DELIVERY">COD</option>
            <option value="RAZORPAY">Razorpay</option>
          </select>
          <select
            aria-label="Payment status"
            value={paymentStatus}
            onChange={(e) => select(setPaymentStatus)(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 text-sm"
          >
            <option value="">All payment states</option>
            <option value="UNPAID">Unpaid</option>
            <option value="PENDING">Pending</option>
            <option value="PAID">Paid</option>
            <option value="REFUNDED">Refunded</option>
          </select>
          <input
            aria-label="Delivery date"
            type="date"
            value={deliveryDate}
            onChange={(e) => select(setDeliveryDate)(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 text-sm"
          />
        </div>
        <div className="mt-6">
          {query.isLoading ? (
            <LoadingState label="Loading orders…" />
          ) : query.isError ? (
            <ErrorState
              message="Unable to load orders."
              onRetry={() => query.refetch()}
            />
          ) : !query.data?.data.length ? (
            <EmptyState
              title="No orders found"
              detail="Try clearing a filter or changing the search."
            />
          ) : (
            <>
              <div role="region" aria-label="Orders table, scroll horizontally" tabIndex={0} className="overflow-x-auto">
                <table className="w-full min-w-[920px] text-left text-sm">
                  <thead className="text-xs uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="pb-3">Order</th>
                      <th className="pb-3">Customer</th>
                      <th className="pb-3">Delivery</th>
                      <th className="pb-3">Payment</th>
                      <th className="pb-3">Total</th>
                      <th className="pb-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {query.data.data.map((order) => (
                      <tr key={order.id}>
                        <td className="py-4">
                          <Link
                            href={`/orders/${order.id}`}
                            className="font-bold text-cyan-700 hover:underline"
                          >
                            #{order.id.slice(0, 8)}
                          </Link>
                          <p className="mt-1 text-xs text-slate-400">
                            {order.kind} ·{" "}
                            {order.items.reduce(
                              (sum, item) => sum + item.quantity,
                              0,
                            )}{" "}
                            pieces
                          </p>
                        </td>
                        <td className="py-4">
                          <p className="font-bold">{order.customer.name}</p>
                          <p className="text-xs text-slate-400">
                            {order.customer.phone ?? "—"}
                          </p>
                        </td>
                        <td className="py-4 text-slate-600">
                          {new Date(order.deliveryDate).toLocaleDateString(
                            "en-IN",
                          )}
                        </td>
                        <td className="py-4">
                          <p>
                            {order.paymentMethod === "CASH_ON_DELIVERY"
                              ? "COD"
                              : "Razorpay"}
                          </p>
                          <p className="text-xs text-slate-400">
                            {order.paymentStatus}
                          </p>
                        </td>
                        <td className="py-4 font-black">
                          {money(order.totalPaise)}
                        </td>
                        <td className="py-4">
                          <Badge
                            tone={
                              order.status === "DELIVERED"
                                ? "green"
                                : order.status === "CANCELLED"
                                  ? "red"
                                  : "cyan"
                            }
                          >
                            {order.status.replaceAll("_", " ")}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-5 flex items-center justify-between">
                <p className="text-xs text-slate-400">
                  Showing {offset + 1}–
                  {Math.min(
                    offset + query.data.data.length,
                    query.data.pagination.total,
                  )}{" "}
                  of {query.data.pagination.total}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    disabled={offset === 0}
                    onClick={() => setOffset(Math.max(0, offset - 25))}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={offset + 25 >= query.data.pagination.total}
                    onClick={() => setOffset(offset + 25)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </Card>
    </AdminShell>
  );
}
