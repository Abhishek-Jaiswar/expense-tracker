"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { FormError, FormField } from "@/components/form-field";
import { toISODate } from "@/lib/format";
import { useCategories, useSaveExpense } from "@/lib/queries";
import type { Expense } from "@/lib/types";

const schema = z.object({
  // Money stays a string end to end. Validate the shape: up to 2 decimals.
  amount: z
    .string()
    .trim()
    .regex(/^\d{1,10}(\.\d{1,2})?$/, "Enter an amount like 12.50")
    .refine((v) => Number(v) > 0, "Amount must be more than zero"),
  description: z.string().trim().min(1, "Describe the expense").max(255),
  spent_on: z.iso.date("Pick a date"),
  category_id: z.string(),
  notes: z.string().max(1000),
});
type Values = z.infer<typeof schema>;

function toValues(expense: Expense | null): Values {
  return {
    amount: expense?.amount ?? "",
    description: expense?.description ?? "",
    spent_on: expense?.spent_on ?? toISODate(new Date()),
    category_id: expense?.category ? String(expense.category.id) : "",
    notes: expense?.notes ?? "",
  };
}

/**
 * Add/edit form in a native <dialog>. showModal() gives focus trapping, Esc to
 * close and an inert background for free: no dialog library needed.
 */
export function ExpenseDialog({
  open,
  expense,
  onClose,
}: {
  open: boolean;
  expense: Expense | null;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const categories = useCategories();
  const save = useSaveExpense();
  const { register, handleSubmit, reset, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: toValues(expense),
  });

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      reset(toValues(expense));
      save.reset();
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
    // `save` is a fresh object each render; we only react to open/expense changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, expense, reset]);

  const onSubmit = handleSubmit((v) =>
    save.mutate(
      {
        id: expense?.id,
        data: {
          amount: v.amount,
          description: v.description,
          spent_on: v.spent_on,
          category_id: v.category_id ? Number(v.category_id) : null,
          notes: v.notes.trim() || null,
        },
      },
      { onSuccess: onClose },
    ),
  );

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="expense-dialog-title"
      className="m-auto w-[min(32rem,calc(100%-2rem))] rounded-lg border border-rule bg-surface p-0 text-ink backdrop:bg-ink/40"
    >
      <form onSubmit={onSubmit} className="space-y-5 p-6" noValidate>
        <h2 id="expense-dialog-title" className="text-xl font-semibold">
          {expense ? "Edit expense" : "Add expense"}
        </h2>
        <FormError message={save.error?.message} />

        <div className="grid grid-cols-2 gap-4">
          <FormField id="amount" label="Amount" error={formState.errors.amount?.message}>
            <input
              id="amount"
              inputMode="decimal"
              placeholder="0.00"
              className="figures field"
              {...register("amount")}
            />
          </FormField>
          <FormField id="spent_on" label="Date" error={formState.errors.spent_on?.message}>
            <input id="spent_on" type="date" className="field" {...register("spent_on")} />
          </FormField>
        </div>
        <FormField id="description" label="Description" error={formState.errors.description?.message}>
          <input
            id="description"
            placeholder="Groceries at the market"
            className="field"
            {...register("description")}
          />
        </FormField>
        <FormField id="category_id" label="Category">
          <select id="category_id" className="field" {...register("category_id")}>
            <option value="">Uncategorised</option>
            {categories.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </FormField>
        <FormField id="notes" label="Notes (optional)" error={formState.errors.notes?.message}>
          <textarea id="notes" rows={2} className="field" {...register("notes")} />
        </FormField>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-quiet" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={save.isPending}>
            {save.isPending ? "Saving…" : expense ? "Save changes" : "Add expense"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
