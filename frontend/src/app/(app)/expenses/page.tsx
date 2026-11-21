"use client";

import { useDeferredValue, useState } from "react";

import { ExpenseDialog } from "@/components/expense-dialog";
import { formatDate, formatMoney } from "@/lib/format";
import { useCategories, useDeleteExpense, useExpenses, useMe } from "@/lib/queries";
import type { Expense } from "@/lib/types";

const PAGE_SIZE = 20;

export default function ExpensesPage() {
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  // useDeferredValue: typing stays responsive; the query uses the settled value.
  const deferredSearch = useDeferredValue(search.trim());

  const me = useMe();
  const currency = me.data?.currency ?? "USD";
  const categories = useCategories();
  const remove = useDeleteExpense();
  const expenses = useExpenses({
    search: deferredSearch || undefined,
    category_id: categoryId ? Number(categoryId) : undefined,
    date_from: dateFrom || undefined,
    date_to: dateTo || undefined,
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
  });

  const total = expenses.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtered = Boolean(search || categoryId || dateFrom || dateTo);

  // Any filter change sends you back to the first page.
  function onFilter<T>(setter: (v: T) => void) {
    return (v: T) => {
      setter(v);
      setPage(0);
    };
  }

  function openEditor(expense: Expense | null) {
    setEditing(expense);
    setDialogOpen(true);
  }

  function confirmDelete(e: Expense) {
    if (window.confirm(`Delete "${e.description}"? This can't be undone.`)) remove.mutate(e.id);
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Expenses</h1>
          <p className="mt-1 text-muted">
            {expenses.data ? `${total} recorded${filtered ? " matching filters" : ""}` : " "}
          </p>
        </div>
        <button className="btn-primary" onClick={() => openEditor(null)}>
          Add expense
        </button>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input
          type="search"
          aria-label="Search descriptions"
          placeholder="Search descriptions"
          className="field"
          value={search}
          onChange={(e) => onFilter(setSearch)(e.target.value)}
        />
        <select
          aria-label="Category"
          className="field"
          value={categoryId}
          onChange={(e) => onFilter(setCategoryId)(e.target.value)}
        >
          <option value="">All categories</option>
          {categories.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          aria-label="From date"
          className="field"
          value={dateFrom}
          onChange={(e) => onFilter(setDateFrom)(e.target.value)}
        />
        <input
          type="date"
          aria-label="To date"
          className="field"
          value={dateTo}
          onChange={(e) => onFilter(setDateTo)(e.target.value)}
        />
      </div>

      {remove.error && (
        <p className="mt-4 text-sm text-alert">Couldn&apos;t delete: {remove.error.message}</p>
      )}

      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[40rem] text-sm">
          <thead className="border-b border-rule text-left text-muted">
            <tr>
              <th scope="col" className="py-2 pr-4 font-medium">
                Date
              </th>
              <th scope="col" className="py-2 pr-4 font-medium">
                Description
              </th>
              <th scope="col" className="py-2 pr-4 font-medium">
                Category
              </th>
              <th scope="col" className="py-2 pr-4 text-right font-medium">
                Amount
              </th>
              <th scope="col" className="py-2">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className={`divide-y divide-rule ${expenses.isPlaceholderData ? "opacity-60" : ""}`}>
            {expenses.data?.items.map((e) => (
              <tr key={e.id}>
                <td className="py-3 pr-4 whitespace-nowrap text-muted">{formatDate(e.spent_on)}</td>
                <td className="py-3 pr-4">
                  {e.description}
                  {e.notes && <p className="mt-0.5 max-w-md truncate text-xs text-muted">{e.notes}</p>}
                </td>
                <td className="py-3 pr-4">
                  {e.category ? (
                    <span className="inline-flex items-center gap-2">
                      <span className="size-2.5 rounded-full" style={{ backgroundColor: e.category.color }} />
                      {e.category.name}
                    </span>
                  ) : (
                    <span className="text-muted">Uncategorised</span>
                  )}
                </td>
                <td className="figures py-3 pr-4 text-right font-medium whitespace-nowrap">
                  {formatMoney(e.amount, currency)}
                </td>
                <td className="py-3 text-right whitespace-nowrap">
                  <button className="btn-quiet px-2 py-1" onClick={() => openEditor(e)}>
                    Edit
                  </button>
                  <button className="btn-danger px-2 py-1" onClick={() => confirmDelete(e)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {expenses.isPending && <p className="py-6 text-muted">Loading expenses…</p>}
        {expenses.isError && (
          <p className="py-6 text-alert">Couldn&apos;t load expenses: {expenses.error.message}</p>
        )}
        {expenses.data?.items.length === 0 && (
          <p className="py-10 text-center text-muted">
            {filtered
              ? "No expenses match these filters. Clear a filter to see more."
              : "No expenses yet. Add your first one."}
          </p>
        )}
      </div>

      {pageCount > 1 && (
        <nav aria-label="Pagination" className="mt-6 flex items-center justify-end gap-3 text-sm">
          <button className="btn-quiet" disabled={page === 0} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          <span className="figures text-muted">
            Page {page + 1} of {pageCount}
          </span>
          <button className="btn-quiet" disabled={page + 1 >= pageCount} onClick={() => setPage(page + 1)}>
            Next
          </button>
        </nav>
      )}

      <ExpenseDialog open={dialogOpen} expense={editing} onClose={() => setDialogOpen(false)} />
    </div>
  );
}
