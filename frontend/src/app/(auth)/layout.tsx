// Route group "(auth)": the parentheses keep it OUT of the URL. /login is
// src/app/(auth)/login/page.tsx. Groups let pages share a layout (this centred
// card) without adding a path segment.

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="grid min-h-screen place-items-center px-4 py-12">
      <div className="w-full max-w-sm">
        <p className="mb-10 text-lg font-semibold tracking-tight">Ledger</p>
        {children}
      </div>
    </main>
  );
}
