"use client";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, RefreshCw, Wifi, WifiOff } from "lucide-react";
import { AdminShell } from "@/components/admin-shell";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/ui";
import { useFeedback } from '@/components/feedback';
import { offalAudit, offalStock, updateOffalStock } from "@/lib/api";
import { useIndiaDate } from '@/lib/use-india-date';

export default function OffalStockPage() {
  const client = useQueryClient();
  const today = useIndiaDate(); const [selectedDate, setDate] = useState<string | null>(null); const date = selectedDate ?? today;
  const [values, setValues] = useState<Record<string, string>>({});
  const { confirm, notify } = useFeedback();
  const [live, setLive] = useState(false);
  const stock = useQuery({
    queryKey: ["offal-stock", date],
    queryFn: () => offalStock(date),
    enabled: Boolean(date),
    refetchInterval: 15_000,
  });
  const audit = useQuery({
    queryKey: ["offal-audit", date],
    queryFn: () => offalAudit(date),
    enabled: Boolean(date),
  });
  useEffect(() => {
    const socket = new WebSocket(
      "wss://api.hextorq.tech/eeman-meats/api/v1/offal/live",
    );
    socket.onopen = () => setLive(true);
    socket.onclose = () => setLive(false);
    socket.onmessage = () => {
      void client.invalidateQueries({ queryKey: ["offal-stock", date] });
      void client.invalidateQueries({ queryKey: ["offal-audit", date] });
    };
    return () => socket.close();
  }, [client, date]);
  const rows = useMemo(() => stock.data?.products ?? [], [stock.data?.products]);
  const payload = useMemo(
    () =>
      rows.filter((row) => Object.prototype.hasOwnProperty.call(values, row.productId) && values[row.productId].trim() !== '').map((row) => ({
        productId: row.productId,
        allocated: Number(values[row.productId]),
      })),
    [rows, values],
  );
  const mutation = useMutation({
    mutationFn: () => updateOffalStock(date, payload),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["offal-stock", date] });
      await client.invalidateQueries({ queryKey: ["offal-audit", date] });
      setValues({});
      notify("Offal stock updated");
    },
    onError: (error) =>
      notify(
        error instanceof Error ? error.message : "Unable to update stock",
        'error',
      ),
  });
  return (
    <AdminShell>
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-black uppercase tracking-[.22em] text-orange-600">
            Operations
          </p>
          <h1 className="text-3xl font-black">Daily offal stock</h1>
          <p className="mt-2 text-sm text-slate-500">
            Set available pieces before today’s sale opens.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {live ? (
            <Badge tone="green">
              <Wifi size={14} className="mr-1" />
              Live connection
            </Badge>
          ) : (
            <Badge tone="red">
              <WifiOff size={14} className="mr-1" />
              Reconnecting
            </Badge>
          )}
          <Button variant="secondary" onClick={() => stock.refetch()}>
            <RefreshCw size={15} className="mr-2 inline" />
            Refresh
          </Button>
        </div>
      </header>
      <Card className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="text-sm font-bold text-slate-700">
            Stock date
            <input
              type="date"
              value={date}
              onChange={async (event) => { const nextDate = event.target.value; if (Object.keys(values).length && !(await confirm({ title: 'Discard unsaved edits?', message: 'Your unsaved stock changes will be lost if you change the date.', confirmLabel: 'Discard changes', destructive: true }))) return; setValues({}); setDate(nextDate); }}
              className="ml-3 rounded-xl border border-slate-200 px-3 py-2"
            />
          </label>
          {stock.data?.window && (
            <div className="text-right">
              <Badge tone={stock.data.window.open ? "green" : "orange"}>
                {stock.data.window.open
                  ? "Ordering open · 6:00–9:00 AM"
                  : "Ordering closed"}
              </Badge>
              <p className="mt-2 text-xs text-slate-500">
                Stock upload window: 1:00–9:00 AM India time
              </p>
            </div>
          )}
        </div>
      </Card>
      {stock.isLoading ? (
        <Card>
          <LoadingState label="Loading offal stock…" />
        </Card>
      ) : stock.isError ? (
        <ErrorState
          message="Unable to load offal stock."
          onRetry={() => stock.refetch()}
        />
      ) : (
        <Card>
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-black">Offal SKUs</h2>
              <p className="text-sm text-slate-500">
                Quantities are pieces. Missing stock remains unavailable to
                customers.
              </p>
            </div>
            <Button
              onClick={async () => { if (await confirm({ title: 'Update offal stock?', message: `Save stock changes for ${payload.length} product(s)?`, confirmLabel: 'Save stock' })) mutation.mutate(); }}
              disabled={mutation.isPending || !payload.length || payload.some((item) => !Number.isInteger(item.allocated) || item.allocated < 0)}
            >
              {mutation.isPending ? "Saving…" : "Save all stock"}
            </Button>
          </div>
          {rows.length ? (
            <div role="region" aria-label="Offal stock table, scroll horizontally" tabIndex={0} className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="pb-3">Product</th>
                    <th className="pb-3">Allocated pieces</th>
                    <th className="pb-3">Sold</th>
                    <th className="pb-3">Remaining</th>
                    <th className="pb-3">State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((row) => (
                    <tr key={row.productId}>
                      <td className="py-4 font-bold">{row.name}</td>
                      <td className="py-4">
                        <input
                          aria-label={`Allocated pieces for ${row.name}`}
                          type="number"
                          min="0"
                          value={values[row.productId] ?? row.allocated ?? ""}
                          placeholder="Unavailable"
                          onChange={(event) =>
                            setValues((current) => ({
                              ...current,
                              [row.productId]: event.target.value,
                            }))
                          }
                          className="w-36 rounded-xl border border-slate-200 px-3 py-2"
                        />
                      </td>
                      <td className="py-4 text-slate-500">{row.sold}</td>
                      <td className="py-4 font-black">
                        {row.remaining ?? "—"}
                      </td>
                      <td className="py-4">
                        <Badge
                          tone={
                            row.status === "AVAILABLE"
                              ? "green"
                              : row.status === "SOLD_OUT"
                                ? "red"
                                : "orange"
                          }
                        >
                          {row.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="No active offal products" />
          )}
        </Card>
      )}
      <Card className="mt-6">
        <div className="mb-4 flex items-center gap-2">
          <CheckCircle2 size={18} className="text-cyan-600" />
          <h2 className="text-lg font-black">Stock activity</h2>
        </div>
        {audit.isLoading ? <LoadingState label="Loading stock history…" /> : audit.isError ? <ErrorState message="Unable to load stock history." onRetry={() => audit.refetch()} /> : audit.data?.length ? (
          <div className="space-y-2">
            {audit.data.slice(0, 10).map((entry) => (
              <div
                key={entry.id}
                className="flex flex-wrap justify-between gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm"
              >
                <span>
                  <strong>{entry.product.name}</strong> changed from{" "}
                  {entry.allocatedBefore} to {entry.allocatedAfter} pieces
                </span>
                <span className="text-xs text-slate-400">
                  {entry.actor.name} ·{" "}
                  {new Date(entry.createdAt).toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-400">
            No stock changes recorded for this date.
          </p>
        )}
      </Card>
    </AdminShell>
  );
}
