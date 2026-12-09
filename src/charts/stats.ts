// Expense analytics calculations for monthly and category chart data.

import type { Category, Expense } from "../types";
import { CATEGORIES } from "../types";

export type MonthTotal = {
  key: string;
  label: string;
  total: number;
};

export type CategoryTotal = {
  category: Category;
  total: number;
};

const MONTH_FORMATTER = new Intl.DateTimeFormat(undefined, {
  month: "short",
  year: "2-digit",
});

export function monthKey(isoDate: string): string {
  return isoDate.slice(0, 7);
}

export function monthlyTotals(expenses: Expense[], months = 6): MonthTotal[] {
  const now = new Date();
  const buckets: MonthTotal[] = [];

  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    buckets.push({
      key,
      label: MONTH_FORMATTER.format(date),
      total: 0,
    });
  }

  const indexByKey = new Map(buckets.map((bucket, index) => [bucket.key, index]));
  for (const expense of expenses) {
    const index = indexByKey.get(monthKey(expense.date));
    if (index !== undefined) {
      buckets[index].total += expense.amount;
    }
  }

  return buckets;
}

export function categoryTotals(expenses: Expense[]): CategoryTotal[] {
  const totals = new Map<Category, number>(CATEGORIES.map((category) => [category, 0]));
  for (const expense of expenses) {
    totals.set(expense.category, (totals.get(expense.category) ?? 0) + expense.amount);
  }
  return CATEGORIES.map((category) => ({
    category,
    total: totals.get(category) ?? 0,
  })).filter((entry) => entry.total > 0);
}

export function thisMonthTotal(expenses: Expense[]): number {
  const key = monthKey(new Date().toISOString());
  return expenses
    .filter((expense) => monthKey(expense.date) === key)
    .reduce((sum, expense) => sum + expense.amount, 0);
}
