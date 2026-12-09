// Expense domain store: filtering and CRUD operations for expense records.

import { createId } from "../lib/id";
import { getExpenses, saveExpenses } from "../storage/db";
import type { Category, Expense } from "../types";

export type ExpenseDraft = {
  amount: number;
  description: string;
  category: Category;
  date: string;
  receiptDataUrl?: string;
};

export function listExpenses(userId: string): Expense[] {
  return getExpenses()
    .filter((expense) => expense.userId === userId)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
}

export function addExpense(userId: string, draft: ExpenseDraft): Expense {
  const expense: Expense = {
    id: createId(),
    userId,
    ...draft,
    description: draft.description.trim(),
    createdAt: new Date().toISOString(),
  };
  saveExpenses([...getExpenses(), expense]);
  return expense;
}

export function updateExpense(userId: string, id: string, draft: ExpenseDraft): Expense {
  const expenses = getExpenses();
  const index = expenses.findIndex((expense) => expense.id === id && expense.userId === userId);
  if (index === -1) {
    throw new Error("Expense not found.");
  }

  const next: Expense = {
    ...expenses[index],
    ...draft,
    description: draft.description.trim(),
  };
  expenses[index] = next;
  saveExpenses(expenses);
  return next;
}

export function deleteExpense(userId: string, id: string): void {
  saveExpenses(getExpenses().filter((expense) => !(expense.id === id && expense.userId === userId)));
}
