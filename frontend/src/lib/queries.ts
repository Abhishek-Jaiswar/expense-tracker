// TanStack Query hooks: the single place that knows how server data is
// fetched, cached and invalidated.
//
// Query keys are hierarchical arrays. Invalidating ["expenses"] refetches
// every query whose key *starts with* "expenses" (lists, summaries...), so
// after creating an expense, the table AND the dashboard refresh automatically.

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "./api";
import type { ExpenseFilters, ExpenseInput } from "./types";

export const keys = {
  me: ["me"] as const,
  categories: ["categories"] as const,
  expenses: (f: ExpenseFilters) => ["expenses", "list", f] as const,
  summary: (from: string, to: string) => ["expenses", "summary", from, to] as const,
};

export function useMe() {
  return useQuery({ queryKey: keys.me, queryFn: api.auth.me, retry: false });
}

export function useCategories() {
  return useQuery({ queryKey: keys.categories, queryFn: api.categories.list });
}

export function useExpenses(filters: ExpenseFilters) {
  return useQuery({
    queryKey: keys.expenses(filters),
    queryFn: () => api.expenses.list(filters),
    placeholderData: (prev) => prev, // keep the old page visible while the next one loads
  });
}

export function useSummary(from: string, to: string) {
  return useQuery({
    queryKey: keys.summary(from, to),
    queryFn: () => api.expenses.summary(from, to),
  });
}

export function useSaveExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id?: number; data: ExpenseInput }) =>
      id ? api.expenses.update(id, data) : api.expenses.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["expenses"] }),
  });
}

export function useDeleteExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.expenses.remove,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["expenses"] }),
  });
}

export function useSaveCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id?: number; data: { name: string; color: string } }) =>
      id ? api.categories.update(id, data) : api.categories.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.categories });
      qc.invalidateQueries({ queryKey: ["expenses"] }); // names/colours shown on expenses
    },
  });
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.categories.remove,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.categories });
      qc.invalidateQueries({ queryKey: ["expenses"] });
    },
  });
}
