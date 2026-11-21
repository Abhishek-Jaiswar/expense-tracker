"use client";

import { useState } from "react";

import { ExpenseDialog } from "@/components/expense-dialog";
import { MonthTrend } from "@/components/month-trend";
import { SpendStrip } from "@/components/spend-strip";
import { formatDate, formatMoney, formatMonth, monthRange, toISODate } from "@/lib/format";
import { useExpenses, useMe, useSummary } from "@/lib/queries";

function addMonths(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth() + n, 1);
}

export default function OverviewPage() {
  const [month, setMonth] = useState(() => addMonths(new Date(), 0));
  const [adding, setAdding] = useState(false);

  const me = useMe();
  const currency = me.data?.currency ?? "USD";
  const { from, to } = monthRange(month);
  const monthKey = from.slice(0, 7);

  // Trend: the selected month and the five before it.
  const trendStart = addMonths(month, -5);
  const trendMonths = Array.from({ length: 6 }, (_, i) => toISODate(addMonths(trendStart, i)).slice(0, 7));

  const summary = useSummary(from, to);
  const trend = useSummary(toISODate(trendStart), to);
  const recent = useExpenses({ date_from: from, date_to: to, limit: 5 });

  const isCurrentMonth = monthKey === toISODate(new Date()).slice(0, 7);
  const total = Number(summary.data?.total ?? 0);

  return (
    <div className="space-y-12">
      <section aria-labelledby="month-heading">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1">
            <button
              className="btn-quiet px-2"
              aria-label="Previous month"
              onClick={() => setMonth(addMonths(month, -1))}
            >
              ‹
            </button>
            <h1 id="month-heading" className="min-w-36 text-center text-lg font-medium">
              {formatMonth(monthKey)}
            </h1>
            <button
              className="btn-quiet px-2"
              aria-label="Next month"
              disabled={isCurrentMonth}
              onClick={() => setMonth(addMonths(month, 1))}
            >
              ›
            </button>
          </div>
          <button className="btn-primary" onClick={() => setAdding(true)}>
            Add expense
          </button>
        </div>

        <p className="figures mt-8 text-5xl font-semibold tracking-tight sm:text-7xl" aria-live="polite">
          {summary.isPending ? <span className="text-rule">—</span> : formatMoney(total, currency)}
        </p>
        <p className="mt-2 text-muted">
          {summary.data
            ? `spent across ${summary.data.count} ${summary.data.count === 1 ? "expense" : "expenses"}`
            : " "}
        </p>

        <div className="mt-10">
          {summary.isError ? (
            <p className="text-alert">Couldn&apos;t load this month. Check your connection and reload.</p>
          ) : summary.data && total > 0 ? (
            <SpendStrip categories={summary.data.by_category} total={total} currency={currency} />
          ) : summary.data ? (
            <p className="border-t border-rule pt-6 text-muted">
              Nothing recorded for {formatMonth(monthKey)}. Add an expense to see where the money goes.
            </p>
          ) : null}
        </div>
      </section>

      <div className="grid gap-12 lg:grid-cols-2">
        <section aria-labelledby="trend-heading">
          <h2 id="trend-heading" className="mb-4 font-medium">
            Last six months
          </h2>
          {trend.data && (
            <MonthTrend
              months={trendMonths}
              data={trend.data.by_month}
              currency={currency}
              selected={monthKey}
            />
          )}
        </section>

        <section aria-labelledby="recent-heading">
          <h2 id="recent-heading" className="mb-4 font-medium">
            Latest this month
          </h2>
          <ul className="divide-y divide-rule border-y border-rule">
            {recent.data?.items.map((e) => (
              <li key={e.id} className="flex items-center gap-3 py-2.5 text-sm">
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: e.category?.color ?? "var(--rule)" }}
                />
                <span className="flex-1 truncate">{e.description}</span>
                <span className="text-muted">{formatDate(e.spent_on)}</span>
                <span className="figures w-24 text-right font-medium">{formatMoney(e.amount, currency)}</span>
              </li>
            ))}
            {recent.data?.items.length === 0 && <li className="py-3 text-sm text-muted">No expenses yet.</li>}
          </ul>
        </section>
      </div>

      <ExpenseDialog open={adding} expense={null} onClose={() => setAdding(false)} />
    </div>
  );
}
