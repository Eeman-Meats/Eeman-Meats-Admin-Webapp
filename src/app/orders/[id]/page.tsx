"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AdminShell } from "@/components/admin-shell";
import {
  Badge,
  Button,
  Card,
  ErrorState,
  LoadingState,
} from "@/components/ui";
import { useFeedback } from '@/components/feedback';
import { adminOrder, OrderStatus, updateAdminOrderStatus } from "@/lib/api";
const statuses: OrderStatus[] = [
  "PLACED",
  "CONFIRMED",
  "PACKING",
  "READY_FOR_DELIVERY",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
];
const money = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN")}`;
function OrderDetailContent() {
  const { id } = useParams<{ id: string }>();
  const { confirm, notify } = useFeedback();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["admin-order", id],
    queryFn: () => adminOrder(id),
    enabled: Boolean(id),
  });
  const mutation = useMutation({
    mutationFn: (status: OrderStatus) => updateAdminOrderStatus(id, status),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["admin-order", id] });
      await client.invalidateQueries({ queryKey: ["admin-orders"] });
      notify("Order status updated");
    },
    onError: (error) =>
      notify(error instanceof Error ? error.message : "Status update failed", 'error'),
  });
  if (query.isLoading || !id)
    return (
      <AdminShell>
        <LoadingState label="Loading order…" />
      </AdminShell>
    );
  if (query.isError || !query.data)
    return (
      <AdminShell>
        <ErrorState
          message="Unable to load this order."
          onRetry={() => query.refetch()}
        />
      </AdminShell>
    );
  const order = query.data;
  const address = order.addressSnapshot ?? {};
  const requestStatus = async (status: OrderStatus) => {
    const message =
      status === "CANCELLED"
        ? "Cancel this order? This cannot be undone."
        : `Move this order to ${status.replaceAll("_", " ")}?`;
    if (await confirm({ title: status === 'CANCELLED' ? 'Cancel order?' : 'Update order status?', message, confirmLabel: status === 'CANCELLED' ? 'Cancel order' : 'Update status', destructive: status === 'CANCELLED' })) mutation.mutate(status);
  };
  return (
    <AdminShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <Link href="/orders" className="text-sm font-bold text-cyan-700">
            ← All orders
          </Link>
          <h1 className="mt-3 text-3xl font-black">
            Order #{order.id.slice(0, 8)}
          </h1>
        </div>
        <Button variant="secondary" onClick={() => window.print()}>
          Print / download
        </Button>
      </div>
      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <div className="flex items-center justify-between">
            <Badge tone={order.kind === "OFFAL" ? "orange" : "cyan"}>
              {order.kind}
            </Badge>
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
          </div>
          <p className="mt-2 text-sm text-slate-500">
            Delivery {new Date(order.deliveryDate).toLocaleDateString("en-IN")}
          </p>
          <div className="mt-6 divide-y divide-slate-100">
            {order.items.map((item) => (
              <div key={item.productName} className="py-4">
                <div className="flex justify-between">
                  <div>
                    <p className="font-bold">
                      {item.productName} × {item.quantity}
                    </p>
                    <p className="text-xs text-slate-400">
                      {item.unitLabel} · {money(item.unitPricePaise)} each
                    </p>
                  </div>
                  <b>{money(item.lineTotalPaise)}</b>
                </div>
                {item.customizationOption && (
                  <p className="mt-2 text-xs font-bold text-orange-700">
                    Choice: {item.customizationOption}
                  </p>
                )}
                {item.note && (
                  <p className="mt-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
                    Note: {item.note}
                  </p>
                )}
              </div>
            ))}
          </div>
          {order.note && (
            <p className="rounded-xl bg-slate-50 p-3 text-sm">
              Order note: {order.note}
            </p>
          )}
          <div className="mt-5 space-y-2 border-t pt-4 text-sm">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <b>{money(order.subtotalPaise)}</b>
            </div>
            <div className="flex justify-between">
              <span>Delivery fee</span>
              <b>{money(order.deliveryPaise)}</b>
            </div>
            <div className="flex justify-between text-lg">
              <b>Total</b>
              <b>{money(order.totalPaise)}</b>
            </div>
          </div>
        </Card>
        <div className="space-y-5">
          <Card>
            <h2 className="text-lg font-black">Customer & delivery</h2>
            <p className="mt-3 font-bold">{order.customer.name}</p>
            <p className="text-sm text-slate-500">
              {order.customer.phone ?? "No phone"}
            </p>
            <div className="mt-4 text-sm leading-6 text-slate-600">
              {address.recipient}
              <br />
              {address.line1}
              {address.line2 && (
                <>
                  <br />
                  {address.line2}
                </>
              )}
              <br />
              {address.city} {address.postalCode}
            </div>
            {address.instructions && (
              <p className="mt-3 text-xs text-slate-500">
                Instructions: {address.instructions}
              </p>
            )}
          </Card>
          <Card>
            <h2 className="text-lg font-black">Payment & status</h2>
            <p className="mt-3 text-sm">
              {order.paymentMethod === "CASH_ON_DELIVERY"
                ? "Cash on delivery"
                : "Razorpay"}{" "}
              · <b>{order.payment.paymentStatus}</b>
            </p>
            <div className="mt-4 print:hidden">
              <p className="mb-2 text-xs font-black uppercase tracking-wider text-slate-400">
                Move order to
              </p>
              {statuses.map((status) => (
                <Button
                  key={status}
                  variant={status === "CANCELLED" ? "danger" : "secondary"}
                  className="mr-2 mb-2"
                  disabled={status === order.status || mutation.isPending}
                  onClick={() => requestStatus(status)}
                >
                  {status.replaceAll("_", " ")}
                </Button>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </AdminShell>
  );
}
export default function OrderDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8">
          <LoadingState label="Loading order…" />
        </div>
      }
    >
      <OrderDetailContent />
    </Suspense>
  );
}
