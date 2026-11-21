"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { FormError, FormField } from "@/components/form-field";
import { api } from "@/lib/api";

const schema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});
type Values = z.infer<typeof schema>;

export default function LoginPage() {
  const router = useRouter();
  const { register, handleSubmit, formState } = useForm<Values>({ resolver: zodResolver(schema) });
  const login = useMutation({
    mutationFn: (v: Values) => api.auth.login(v.email, v.password),
    onSuccess: () => {
      router.replace("/");
      router.refresh(); // re-run proxy.ts now that the cookie exists
    },
  });

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Sign in</h1>
      <p className="mt-2 text-muted">Pick up where your ledger left off.</p>

      <form onSubmit={handleSubmit((v) => login.mutate(v))} className="mt-8 space-y-5" noValidate>
        <FormError message={login.error?.message} />
        <FormField id="email" label="Email" error={formState.errors.email?.message}>
          <input id="email" type="email" autoComplete="email" className="field" {...register("email")} />
        </FormField>
        <FormField id="password" label="Password" error={formState.errors.password?.message}>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            className="field"
            {...register("password")}
          />
        </FormField>
        <button type="submit" className="btn-primary w-full" disabled={login.isPending}>
          {login.isPending ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <p className="mt-6 text-sm text-muted">
        New here?{" "}
        <Link href="/register" className="font-medium text-ink underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </>
  );
}
