"use client";
import { useState } from "react";
import { useIndiaDate } from '@/lib/use-india-date';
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
type Row = Record<string, unknown>;
type Report = {
  from: string;
  to: string;
  sales: { orders: number; revenuePaise: number };
  products: Row[];
  categories: Row[];
  stock: Row[];
  deliveries: Row[];
  payments: Row[];
};
type Audit = { items: Row[]; total: number };
const text = (v: unknown): string =>
  v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
export default function ReportsPage() {
  const today = useIndiaDate(); const [selectedFrom, setFrom] = useState<string | null>(null); const [selectedTo, setTo] = useState<string | null>(null);
  const to = selectedTo ?? today; const from = selectedFrom ?? (today ? new Date(Date.parse(`${today}T00:00:00Z`) - 6 * 86400000).toISOString().slice(0, 10) : '');
  const [view, setView] = useState("products");
  const [actorId, setActorId] = useState("");
  const [offset, setOffset] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  const audit = view === "audit" || view === "stock-audit";
  const params = new URLSearchParams({
    from,
    to,
    ...(audit
      ? { offset: String(offset), ...(actorId ? { actorId } : {}) }
      : {}),
  });
  const report = useQuery({
    queryKey: ["reports", from, to, view, actorId, offset],
    enabled: Boolean(from && to),
    queryFn: () =>
      apiRequest<Report | Audit>(
        `/admin/reports${audit ? `/${view}` : ""}?${params}`,
      ),
  });
  const data = report.data;
  const rows: Row[] = !data
    ? []
    : audit
      ? (data as Audit).items
      : view === "sales"
        ? [(data as Report).sales]
        : ((data as unknown as Record<string, Row[]>)[view] ?? []);
  const exportCsv = async () => {
    setExportError(''); setExporting(true);
    try {
    const exportRows = audit ? (await apiRequest<Audit>(`/admin/reports/${view}-export?${new URLSearchParams({ from, to, ...(actorId ? { actorId } : {}) })}`)).items : rows;
    if (!exportRows.length) return;
    const keys = Array.from(new Set(exportRows.flatMap((r) => Object.keys(r))));
    const escape = (v: unknown) =>
      `"${text(v)
        .replace(/^[=+\-@\t\r]/, "'\u0024&")
        .replaceAll('"', '""')}"`;
    const csv = [
      keys.map(escape).join(","),
      ...exportRows.map((r) => keys.map((k) => escape(r[k])).join(",")),
    ].join("\r\n");
    const url = URL.createObjectURL(
      new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `${view}-${from}-${to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    } catch { setExportError('Could not export the report. Please try again.'); } finally { setExporting(false); }
  };
  return (
    <AdminShell>
      <header className="mb-6">
        <h1 className="text-3xl font-black">Reports & audit</h1>
        <p className="mt-2 text-sm text-slate-500">
          Date range uses India time. Sales exclude cancelled orders and include
          delivery fees.
        </p>
      </header>
      <Card>
        <div className="flex flex-wrap gap-2">
          <input
            aria-label="From date"
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setOffset(0);
            }}
            className="rounded-xl border p-2"
          />
          <input
            aria-label="To date"
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setOffset(0);
            }}
            className="rounded-xl border p-2"
          />
          <select
            aria-label="Report"
            value={view}
            onChange={(e) => {
              setView(e.target.value);
              setOffset(0);
            }}
            className="rounded-xl border p-2"
          >
            {[
              ["sales", "Sales"],
              ["products", "Products"],
              ["categories", "Categories"],
              ["stock", "Offal stock"],
              ["deliveries", "Deliveries"],
              ["payments", "Online payments"],
              ["audit", "Admin changes"],
              ["stock-audit", "Stock changes"],
            ].map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
          {audit && (
            <input
              aria-label="Admin ID"
              placeholder="Admin ID (optional)"
              value={actorId}
              onChange={(e) => {
                setActorId(e.target.value);
                setOffset(0);
              }}
              className="rounded-xl border p-2"
            />
          )}
          <Button
            variant="secondary"
            disabled={!rows.length || exporting}
            onClick={exportCsv}
          >
            {exporting ? 'Exporting…' : `Export ${audit ? 'all filtered entries' : 'report'} CSV`}
          </Button>
        </div>
        {exportError && <ErrorState message={exportError} />}
        <p className="mt-3 text-xs text-slate-500">
          Sales and payments use order or checkout creation date; stock uses
          sale date. Delivery report is grouped by orders created in the
          selected range. Amounts are in paise. Audit history starts when
          logging was enabled.
        </p>
        {report.isLoading ? (
          <LoadingState />
        ) : report.isError ? (
          <ErrorState
            message="Unable to load report. Check the date range and admin ID."
            onRetry={() => report.refetch()}
          />
        ) : !rows.length ? (
          <EmptyState title="No records for this range" />
        ) : (
          <div role="region" aria-label="Report table, scroll horizontally" tabIndex={0} className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  {Object.keys(rows[0]).map((k) => (
                    <th className="p-2" key={k}>
                      {k}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr className="border-t" key={i}>
                    {Object.keys(rows[0]).map((k) => (
                      <td
                        className="max-w-xs whitespace-pre-wrap break-words p-2"
                        key={k}
                      >
                        {text(row[k])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {audit && data && (
          <div className="mt-4 flex gap-2">
            <span>{(data as Audit).total} entries</span>
            <Button
              variant="secondary"
              disabled={!offset}
              onClick={() => setOffset(Math.max(0, offset - 25))}
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              disabled={offset + 25 >= (data as Audit).total}
              onClick={() => setOffset(offset + 25)}
            >
              Next
            </Button>
          </div>
        )}
      </Card>
    </AdminShell>
  );
}
