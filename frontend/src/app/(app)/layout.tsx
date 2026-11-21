import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";

// Everything behind login is per-user and time-dependent ("this month"), so
// none of it belongs in a prerendered static shell. AppShell calls `use(io())`,
// which suspends during prerender; this boundary's fallback is what gets
// prerendered instead. In the browser, io() resolves immediately.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
