// TypeScript mirrors of the backend's Pydantic response schemas
// (backend/app/schemas). Money arrives as a *string* ("12.50") because the API
// serialises Decimal exactly; never parseFloat it for arithmetic.

export interface User {
  id: number;
  email: string;
  full_name: string;
  currency: string;
  created_at: string;
}

export interface Category {
  id: number;
  name: string;
  color: string;
}

export interface Expense {
  id: number;
  amount: string;
  description: string;
  spent_on: string; // "YYYY-MM-DD"
  notes: string | null;
  category: Category | null;
  created_at: string;
}

export interface Page<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface CategoryTotal {
  category_id: number | null;
  name: string;
  color: string;
  total: string;
  count: number;
}

export interface Summary {
  date_from: string;
  date_to: string;
  total: string;
  count: number;
  by_category: CategoryTotal[];
  by_month: { month: string; total: string }[];
}

export interface ExpenseInput {
  amount: string;
  description: string;
  spent_on: string;
  category_id: number | null;
  notes: string | null;
}

export interface ExpenseFilters {
  date_from?: string;
  date_to?: string;
  category_id?: number;
  search?: string;
  limit?: number;
  offset?: number;
}
