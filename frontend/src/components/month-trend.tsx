"use client";

import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { formatMoney, formatMonth } from "@/lib/format";

/** Last N months of totals; the selected month is highlighted. Empty months show as zero. */
export function MonthTrend({
  months,
  data,
  currency,
  selected,
}: {
  months: string[]; // "YYYY-MM", oldest first
  data: { month: string; total: string }[];
  currency: string;
  selected: string;
}) {
  const byMonth = new Map(data.map((d) => [d.month, Number(d.total)]));
  const rows = months.map((m) => ({ month: m, total: byMonth.get(m) ?? 0 }));

  return (
    <div className="h-48 w-full" role="img" aria-label="Spending per month over the last six months">
      <ResponsiveContainer>
        <BarChart data={rows} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
          <XAxis
            dataKey="month"
            tickFormatter={(m: string) => formatMonth(m).split(" ")[0]}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--muted)", fontSize: 12 }}
          />
          <YAxis hide />
          <Tooltip
            cursor={{ fill: "var(--rule)", opacity: 0.4 }}
            formatter={(v) => formatMoney(Number(v), currency)}
            labelFormatter={(m) => formatMonth(String(m))}
            contentStyle={{
              background: "var(--surface)",
              border: "1px solid var(--rule)",
              borderRadius: 6,
              color: "var(--ink)",
            }}
          />
          <Bar dataKey="total" name="Spent" radius={[3, 3, 0, 0]}>
            {rows.map((r) => (
              <Cell key={r.month} fill={r.month === selected ? "var(--money)" : "var(--rule)"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
