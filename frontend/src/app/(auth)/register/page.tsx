"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { FormError, FormField } from "@/components/form-field";
import { api } from "@/lib/api";
import { CURRENCIES } from "@/lib/currencies";

// Mirrors backend/app/schemas/user.py:UserCreate. The backend re-validates;
// this copy only exists to give instant feedback.
const schema = z.object({
  full_name: z.string().trim().min(1, "Enter your name").max(120),
  email: z.email("Enter a valid email address"),
  password: z.string().min(8, "Use at least 8 characters").max(128),
  currency: z.string().length(3),
});
type Values = z.infer<typeof schema>;

export default function RegisterPage() {
  const router = useRouter();
  const { register, handleSubmit, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { currency: "INR" },
  });
  const signUp = useMutation({
    mutationFn: api.auth.register,
    onSuccess: () => {
      router.replace("/");
      router.refresh();
    },
  });

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Create your ledger</h1>
      <p className="mt-2 text-muted">We&apos;ll set up eight starter categories you can rename later.</p>

      <form onSubmit={handleSubmit((v) => signUp.mutate(v))} className="mt-8 space-y-5" noValidate>
        <FormError message={signUp.error?.message} />
        <FormField id="full_name" label="Name" error={formState.errors.full_name?.message}>
          <input id="full_name" autoComplete="name" className="field" {...register("full_name")} />
        </FormField>
        <FormField id="email" label="Email" error={formState.errors.email?.message}>
          <input id="email" type="email" autoComplete="email" className="field" {...register("email")} />
        </FormField>
        <FormField id="password" label="Password" error={formState.errors.password?.message}>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            className="field"
            {...register("password")}
          />
        </FormField>
        <FormField id="currency" label="Currency" error={formState.errors.currency?.message}>
          <select id="currency" className="field" {...register("currency")}>
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </FormField>
        <button type="submit" className="btn-primary w-full" disabled={signUp.isPending}>
          {signUp.isPending ? "Creating account…" : "Create account"}
        </button>
      </form>

      <p className="mt-6 text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-ink underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </>
  );
}
