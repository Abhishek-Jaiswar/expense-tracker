"use client";

import { useQueryClient } from "@tanstack/react-query";
import { io } from "next/cache";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, use, useEffect } from "react";

import { ApiError, api } from "@/lib/api";
import { useMe } from "@/lib/queries";

const NAV = [
  { href: "/", label: "Overview" },
  { href: "/expenses", label: "Expenses" },
  { href: "/categories", label: "Categories" },
  { href: "/settings", label: "Settings" },
];

export function AppShell({ children }: { children: ReactNode }) {
  use(io()); // see (app)/layout.tsx
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const me = useMe();

  // Cookie present but expired/invalid: the API says 401, so send the user to sign in.
  const unauthenticated = me.error instanceof ApiError && me.error.status === 401;
  useEffect(() => {
    if (unauthenticated) router.replace("/login");
  }, [unauthenticated, router]);

  async function signOut() {
    await api.auth.logout();
    queryClient.clear(); // drop every cached response belonging to this user
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col md:flex-row">
      <header className="flex items-center justify-between gap-4 border-b border-rule px-4 py-4 md:w-56 md:flex-col md:items-stretch md:justify-start md:border-r md:border-b-0 md:px-6 md:py-8">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          Ledger
        </Link>
        <nav aria-label="Main" className="flex gap-1 overflow-x-auto md:mt-10 md:flex-col">
          {NAV.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-md px-3 py-1.5 text-sm whitespace-nowrap transition-colors ${
                  active ? "bg-ink text-paper" : "text-muted hover:bg-ink/5 hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="hidden md:mt-auto md:block">
          {me.data && <p className="truncate text-sm font-medium">{me.data.full_name}</p>}
          <button onClick={signOut} className="mt-1 text-sm text-muted hover:text-ink">
            Sign out
          </button>
        </div>
        <button onClick={signOut} className="text-sm text-muted hover:text-ink md:hidden">
          Sign out
        </button>
      </header>
      <main className="min-w-0 flex-1 px-4 py-8 md:px-10 md:py-10">{children}</main>
    </div>
  );
}
