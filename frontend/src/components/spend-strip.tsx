import { formatMoney } from "@/lib/format";
import type { CategoryTotal } from "@/lib/types";

/**
 * The month's spending as one continuous strip, like a till receipt torn into
 * segments: each category's width is its share of the total. Below it, the same
 * data as an accessible list (the strip itself is decorative for screen readers).
 */
export function SpendStrip({
  categories,
  total,
  currency,
}: {
  categories: CategoryTotal[];
  total: number;
  currency: string;
}) {
  if (total <= 0) return null;
  return (
    <div>
      <div className="flex h-4 w-full gap-0.5 overflow-hidden rounded-sm" aria-hidden="true">
        {categories.map((c) => (
          <div
            key={c.category_id ?? "none"}
            style={{ flexGrow: Number(c.total), backgroundColor: c.color }}
            className="min-w-1"
            title={c.name}
          />
        ))}
      </div>
      <ul className="mt-6 divide-y divide-rule">
        {categories.map((c) => {
          const share = (Number(c.total) / total) * 100;
          return (
            <li key={c.category_id ?? "none"} className="flex items-center gap-3 py-2.5 text-sm">
              <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: c.color }} />
              <span className="flex-1 truncate">{c.name}</span>
              <span className="figures w-12 text-right text-muted">{share.toFixed(0)}%</span>
              <span className="figures w-28 text-right font-medium">{formatMoney(c.total, currency)}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
