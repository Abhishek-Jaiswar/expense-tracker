"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { FormError, FormField } from "@/components/form-field";
import { api } from "@/lib/api";
import { CURRENCIES } from "@/lib/currencies";
import { keys, useMe } from "@/lib/queries";
import type { User } from "@/lib/types";

function SettingsForm({ user }: { user: User }) {
  const qc = useQueryClient();
  const [fullName, setFullName] = useState(user.full_name);
  const [currency, setCurrency] = useState(user.currency);
  const save = useMutation({
    mutationFn: api.auth.update,
    onSuccess: (updated) => qc.setQueryData(keys.me, updated), // no refetch needed
  });

  return (
    <form
      className="mt-8 space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate({ full_name: fullName.trim(), currency });
      }}
    >
      <FormError message={save.error?.message} />
      <FormField id="email" label="Email">
        <input id="email" value={user.email} disabled className="field opacity-70" />
      </FormField>
      <FormField id="full_name" label="Name">
        <input
          id="full_name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="field"
        />
      </FormField>
      <FormField id="currency" label="Display currency">
        <select
          id="currency"
          value={currency}
          onChange={(e) => setCurrency(e.target.value)}
          className="field"
        >
          {CURRENCIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.label}
            </option>
          ))}
        </select>
      </FormField>
      <div className="flex items-center gap-4">
        <button type="submit" className="btn-primary" disabled={save.isPending || !fullName.trim()}>
          {save.isPending ? "Saving…" : "Save changes"}
        </button>
        {save.isSuccess && <p className="text-sm text-money">Changes saved</p>}
      </div>
    </form>
  );
}

export default function SettingsPage() {
  const me = useMe();
  return (
    <div className="max-w-md">
      <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
      <p className="mt-1 text-muted">
        Changing the currency changes how amounts are shown, not the amounts themselves.
      </p>
      {me.data && <SettingsForm user={me.data} />}
    </div>
  );
}
