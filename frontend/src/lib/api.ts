// Thin, typed wrapper around fetch for the FastAPI backend.
//
// All calls go to the SAME origin under /api/v1. In dev, Next.js rewrites
// /api/* to the backend (next.config.ts); in prod, nginx does. Because it's
// same-origin, the browser automatically sends the httpOnly auth cookie, and
// our JavaScript never touches the token at all.

import type { Category, Expense, ExpenseFilters, ExpenseInput, Page, Summary, User } from "./types";

const BASE = "/api/v1";

/** Error carrying the HTTP status and a human-readable message from the API. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Extract a message from either our AppError shape or FastAPI's 422 shape. */
function messageFrom(body: unknown, fallback: string): string {
  if (body && typeof body === "object") {
    const b = body as Record<string, unknown>;
    const err = b.error as { message?: string } | undefined;
    if (err?.message) return err.message;
    // FastAPI validation errors: {"detail": [{"loc": [...], "msg": "..."}]}
    if (Array.isArray(b.detail) && b.detail.length > 0) {
      const first = b.detail[0] as { loc?: unknown[]; msg?: string };
      const field = first.loc?.at(-1);
      return field ? `${String(field)}: ${first.msg}` : (first.msg ?? fallback);
    }
    if (typeof b.detail === "string") return b.detail;
  }
  return fallback;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...init.headers },
  });
  if (res.status === 204) return undefined as T;
  const body: unknown = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, messageFrom(body, res.statusText));
  return body as T;
}

function query(params: object): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
  }
  const s = qs.toString();
  return s ? `?${s}` : "";
}

const json = (data: unknown) => JSON.stringify(data);

export const api = {
  auth: {
    me: () => request<User>("/auth/me"),
    login: (email: string, password: string) =>
      request<User>("/auth/login", { method: "POST", body: json({ email, password }) }),
    register: (data: { email: string; full_name: string; password: string; currency: string }) =>
      request<User>("/auth/register", { method: "POST", body: json(data) }),
    logout: () => request<void>("/auth/logout", { method: "POST" }),
    update: (data: Partial<Pick<User, "full_name" | "currency">>) =>
      request<User>("/auth/me", { method: "PATCH", body: json(data) }),
  },
  categories: {
    list: () => request<Category[]>("/categories"),
    create: (data: { name: string; color: string }) =>
      request<Category>("/categories", { method: "POST", body: json(data) }),
    update: (id: number, data: Partial<{ name: string; color: string }>) =>
      request<Category>(`/categories/${id}`, { method: "PATCH", body: json(data) }),
    remove: (id: number) => request<void>(`/categories/${id}`, { method: "DELETE" }),
  },
  expenses: {
    list: (filters: ExpenseFilters) => request<Page<Expense>>(`/expenses${query(filters)}`),
    summary: (date_from: string, date_to: string) =>
      request<Summary>(`/expenses/summary${query({ date_from, date_to })}`),
    create: (data: ExpenseInput) => request<Expense>("/expenses", { method: "POST", body: json(data) }),
    update: (id: number, data: Partial<ExpenseInput>) =>
      request<Expense>(`/expenses/${id}`, { method: "PATCH", body: json(data) }),
    remove: (id: number) => request<void>(`/expenses/${id}`, { method: "DELETE" }),
  },
};
