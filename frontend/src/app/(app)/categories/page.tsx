"use client";

import { useState } from "react";

import { useCategories, useDeleteCategory, useSaveCategory } from "@/lib/queries";
import type { Category } from "@/lib/types";

const SWATCHES = ["#f97316", "#3b82f6", "#8b5cf6", "#06b6d4", "#ec4899", "#22c55e", "#eab308", "#64748b"];

function CategoryRow({ category }: { category: Category }) {
  const [name, setName] = useState(category.name);
  const [color, setColor] = useState(category.color);
  const save = useSaveCategory();
  const remove = useDeleteCategory();
  const dirty = name.trim() !== category.name || color !== category.color;

  return (
    <li className="py-3">
      <form
        className="flex flex-wrap items-center gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate({ id: category.id, data: { name: name.trim(), color } });
        }}
      >
        <input
          type="color"
          aria-label={`Colour for ${category.name}`}
          value={color}
          onChange={(e) => setColor(e.target.value)}
          className="size-8 cursor-pointer rounded border border-rule bg-transparent"
        />
        <input
          aria-label="Category name"
          value={name}
          maxLength={50}
          onChange={(e) => setName(e.target.value)}
          className="field max-w-xs flex-1"
        />
        {dirty && (
          <button type="submit" className="btn-primary py-1.5" disabled={save.isPending || !name.trim()}>
            Save
          </button>
        )}
        <button
          type="button"
          className="ml-auto btn-danger py-1.5"
          onClick={() => {
            if (window.confirm(`Delete "${category.name}"? Its expenses will become uncategorised.`)) {
              remove.mutate(category.id);
            }
          }}
        >
          Delete
        </button>
      </form>
      {(save.error || remove.error) && (
        <p className="mt-2 text-sm text-alert">{(save.error ?? remove.error)?.message}</p>
      )}
    </li>
  );
}

export default function CategoriesPage() {
  const categories = useCategories();
  const create = useSaveCategory();
  const [name, setName] = useState("");
  const [color, setColor] = useState(SWATCHES[0]);

  return (
    <div className="max-w-2xl">
      <h1 className="text-3xl font-semibold tracking-tight">Categories</h1>
      <p className="mt-1 text-muted">Group expenses the way you think about your money.</p>

      <form
        className="mt-8 flex flex-wrap items-center gap-3 border-y border-rule py-4"
        onSubmit={(e) => {
          e.preventDefault();
          create.mutate({ data: { name: name.trim(), color } }, { onSuccess: () => setName("") });
        }}
      >
        <input
          type="color"
          aria-label="Colour for new category"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          className="size-8 cursor-pointer rounded border border-rule bg-transparent"
        />
        <input
          aria-label="New category name"
          placeholder="New category, e.g. Travel"
          value={name}
          maxLength={50}
          onChange={(e) => setName(e.target.value)}
          className="field max-w-xs flex-1"
        />
        <button type="submit" className="btn-primary" disabled={!name.trim() || create.isPending}>
          Add category
        </button>
        {create.error && <p className="w-full text-sm text-alert">{create.error.message}</p>}
      </form>

      {categories.isPending && <p className="py-6 text-muted">Loading categories…</p>}
      <ul className="divide-y divide-rule">
        {categories.data?.map((c) => (
          // key includes the saved values so the row's local state resets after a save
          <CategoryRow key={`${c.id}-${c.name}-${c.color}`} category={c} />
        ))}
      </ul>
      {categories.data?.length === 0 && <p className="py-6 text-muted">No categories yet. Add one above.</p>}
    </div>
  );
}
