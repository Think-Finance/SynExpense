// Shared TypeScript domain types and category definitions used across the app.

export const CATEGORIES = [
  "Food",
  "Transport",
  "Housing",
  "Utilities",
  "Health",
  "Entertainment",
  "Shopping",
  "Other",
] as const;

export type Category = (typeof CATEGORIES)[number];

export type User = {
  id: string;
  name: string;
  email: string;
  passwordHash?: string;
};

export const CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD", "JPY", "INR", "NGN"] as const;

export type Currency = (typeof CURRENCIES)[number];

export type Expense = {
  id: string;
  userId: string;
  amount: number;
  description: string;
  category: Category;
  date: string;
  receiptDataUrl?: string;
  createdAt: string;
};

export type Session = {
  userId: string;
};

export type ThemePreference = "light" | "dark";

export type AppSettings = {
  currency: Currency;
  compactView: boolean;
  notifications: boolean;
  theme: ThemePreference;
};
