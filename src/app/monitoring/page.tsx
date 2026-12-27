"use client";
import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { AdminShell } from "@/components/admin-shell";
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/ui";
import { apiRequest } from "@/lib/api";

type Customer = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  isActive: boolean;
  createdAt: string;
};
type Detail = Customer & {
  addresses: {
    id: string;
    label: string;
    recipient: string;
    phone: string;
    line1: string;
    line2: string | null;
    city: string;
    postalCode: string;
  }[];
};
type CustomerOrder = { id: string; kind: string; status: string; totalPaise: number };
type Entry = {
  id: string;
  kind: string;
  status: string;
  amountPaise?: number;
  totalPaise?: number;
  orderId?: string | null;
  paymentId?: string | null;
  refundId?: string | null;
  expiresAt?: string;
  createdAt: string;
  errorCode?: string | null;
  checkout?: { id: string; kind: string; status: string; amountPaise: number; orderId: string | null };
};
type Page<T> = { items: T[]; total: number; offset: number; limit: number };
const money = (paise: number) => `₹${(paise / 100).toFixed(2)}`;
export default function MonitoringPage() {
  const [tab, setTab] = useState("customers");
  const [search, setSearch] = useState("");
  const [view, setView] = useState("ALL");
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState("");
  const [orderOffset, setOrderOffset] = useState(0);
  const customers = useQuery({
    queryKey: ["monitor-customers", search, offset],
    enabled: tab === "customers",
    queryFn: () =>
      apiRequest<Page<Customer>>(
        `/admin/monitoring/customers?${new URLSearchParams({ search, offset: String(offset) })}`,
      ),
  });
  const detail = useQuery({
    queryKey: ["monitor-customer", selected],
    enabled: Boolean(selected) && tab === "customers",
    queryFn: () =>
      apiRequest<Detail>(`/admin/monitoring/customers/${selected}`),
  });
  const payments = useQuery({
    queryKey: ["monitor-payments", tab, view, offset],
    enabled: tab !== "customers",
    queryFn: () =>
      apiRequest<Page<Entry>>(
        `/admin/monitoring/${tab === "cod" ? "cod" : tab === "failures" ? "failures" : "payments"}?${new URLSearchParams({ offset: String(offset), ...(tab === "payments" ? { view } : {}) })}`,
      ),
  });
  const history = useQuery({ queryKey: ['monitor-history', selected, orderOffset], enabled: Boolean(selected) && tab === 'customers', queryFn: () => apiRequest<Page<CustomerOrder>>(`/admin/monitoring/customers/${selected}/orders?offset=${orderOffset}`) });
  const data = tab === "customers" ? customers : payments;
  return (
    <AdminShell>
      <header className="mb-6">
        <h1 className="text-3xl font-black">Customers & payments</h1>
        <p className="mt-2 text-sm text-slate-500">
          Read-only monitoring of customer accounts and recorded payment states.
        </p>
      </header>
      <Card>
        <div className="flex flex-wrap gap-2">
          {[
            ["customers", "Customers"],
            ["payments", "Online checkouts"],
            ["failures", "Failed attempts"],
            ["cod", "COD orders"],
          ].map(([key, label]) => (
            <Button
              key={key}
              variant={tab === key ? "primary" : "secondary"}
              onClick={() => {
                setTab(key);
                setOffset(0);
                setSelected("");
              }}
            >
              {label}
            </Button>
          ))}
        </div>
        <div className="mt-5">
          {tab === "customers" ? (
            <input
              aria-label="Search customers"
              placeholder="Search name or phone"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setOffset(0);
              }}
              className="w-full rounded-xl border border-slate-200 p-3"
            />
          ) : (
            tab === "payments" && (
              <>
                <select
                  aria-label="Payment view"
                  value={view}
                  onChange={(e) => {
                    setView(e.target.value);
                    setOffset(0);
                  }}
                  className="rounded-xl border border-slate-200 p-3"
                >
                  <option value="ALL">All checkouts</option>
                  <option value="REFUNDS">Refund states</option>
                  <option value="EXPIRED">Expired offal reservations</option>
                </select>
                <p className="mt-2 text-xs text-slate-500">
                  Expiry alone does not mean a payment failed. Refund states show the backend’s last recorded status.
                </p>
              </>
            )
          )}
        </div>
        <div className="mt-5">
          {data.isLoading ? (
            <LoadingState />
          ) : data.isError ? (
            <ErrorState
              message="Unable to load monitoring data."
              onRetry={() => data.refetch()}
            />
          ) : tab === "customers" ? (
            !customers.data?.items.length ? (
              <EmptyState title="No customers found" />
            ) : (
              <div className="space-y-2">
                {customers.data.items.map((c) => (
                  <button
                    key={c.id}
                    className="flex w-full justify-between rounded-xl border p-4 text-left"
                  onClick={() => { setSelected(c.id); setOrderOffset(0); }}
                  >
                    <span>
                      <b>{c.name}</b> · {c.phone ?? "No phone"}
                    </span>
                    <span>{c.isActive ? "Active" : "Inactive"}</span>
                  </button>
                ))}
              </div>
            )
          ) : !payments.data?.items.length ? (
            <EmptyState title="No records found" />
          ) : (
            <div className="space-y-2">
              {payments.data.items.map((p) => (
                <div key={p.id} className="rounded-xl border p-4 text-sm">
                  <div className="flex flex-wrap justify-between gap-2">
                    <b>
                      {p.checkout?.kind ?? p.kind} · {p.checkout ? `Failed attempt (checkout: ${p.checkout.status})` : p.status}
                    </b>
                    <b>{money(p.checkout?.amountPaise ?? p.amountPaise ?? p.totalPaise ?? 0)}</b>
                  </div>
                  <p className="mt-2 text-slate-500">
                    Record: {p.id} ·{" "}
                    {new Date(p.createdAt).toLocaleString("en-IN")}
                  </p>
                  {p.orderId && (
                    <Link
                      className="text-cyan-700 underline"
                      href={`/orders/${p.orderId}`}
                    >
                      View order
                    </Link>
                  )}
                  {tab === "cod" && (
                    <Link
                      className="text-cyan-700 underline"
                      href={`/orders/${p.id}`}
                    >
                      View order
                    </Link>
                  )}
                  {p.paymentId && <p>Payment ID: {p.paymentId}</p>}
                  {p.errorCode && <p>Failure code: {p.errorCode}</p>}
                  {p.refundId && <p>Refund ID: {p.refundId}</p>}
                  {p.expiresAt && (
                    <p>
                      Expires: {new Date(p.expiresAt).toLocaleString("en-IN")}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
        {data.data && (
          <div className="mt-5 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              {data.data.total} records
            </span>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                disabled={!offset}
                onClick={() => setOffset(Math.max(0, offset - 25))}
              >
                Previous
              </Button>
              <Button
                variant="secondary"
                disabled={offset + 25 >= data.data.total}
                onClick={() => setOffset(offset + 25)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>
      {selected && tab === "customers" && (
        <Card className="mt-5">
          <div className="flex justify-between">
            <h2 className="text-xl font-black">Customer profile</h2>
            <Button variant="secondary" onClick={() => setSelected("")}>
              Close
            </Button>
          </div>
          {detail.isLoading ? (
            <LoadingState />
          ) : detail.isError || !detail.data ? (
            <ErrorState message="Unable to load customer." />
          ) : (
            <>
              <p className="mt-4 font-bold">
                {detail.data.name} ·{" "}
                {detail.data.isActive ? "Active" : "Inactive"}
              </p>
              <p className="text-sm">
                {detail.data.phone}{" "}
                {detail.data.email && `· ${detail.data.email}`}
              </p>
              <h3 className="mt-5 font-bold">Saved addresses</h3>
              {detail.data.addresses.length ? (
                detail.data.addresses.map((a) => (
                  <p key={a.id} className="mt-2 text-sm">
                    {a.label}:{" "}
                    {[
                      a.recipient,
                      a.line1,
                      a.line2,
                      a.city,
                      a.postalCode,
                      a.phone,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                ))
              ) : (
                <p className="text-sm text-slate-500">No saved addresses.</p>
              )}
              <h3 className="mt-5 font-bold">Order history</h3>
              {history.isLoading ? <LoadingState /> : history.isError ? <ErrorState message="Unable to load order history." onRetry={() => history.refetch()} /> : history.data?.items.length ? (
                history.data.items.map((o) => (
                  <p key={o.id} className="mt-2 text-sm">
                    <Link
                      href={`/orders/${o.id}`}
                      className="text-cyan-700 underline"
                    >
                      #{o.id.slice(0, 8)}
                    </Link>{" "}
                    · {o.kind} · {o.status} · {money(o.totalPaise)}
                  </p>
                ))
              ) : (
                <p className="text-sm text-slate-500">No orders.</p>
              )}
              {history.data && <div className="mt-3 flex gap-2"><span>{history.data.total} orders</span><Button variant="secondary" disabled={!orderOffset} onClick={() => setOrderOffset(Math.max(0, orderOffset - 25))}>Previous</Button><Button variant="secondary" disabled={orderOffset + 25 >= history.data.total} onClick={() => setOrderOffset(orderOffset + 25)}>Next</Button></div>}
            </>
          )}
        </Card>
      )}
    </AdminShell>
  );
}
