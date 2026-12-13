// Browser persistence adapter for users, expenses, and the active session.

import type { AppSettings, Expense, Session, User } from "../types";

const USERS_KEY = "synexpense.users";
const EXPENSES_KEY = "synexpense.expenses";
const SESSION_KEY = "synexpense.session";
const SETTINGS_KEY = "synexpense.settings";

const DEFAULT_SETTINGS: AppSettings = {
  currency: "USD",
  compactView: false,
  notifications: true,
  theme: "light",
};

function readJson<T>(key: string, fallback: T): T {
  const raw = localStorage.getItem(key);
  if (!raw) {
    return fallback;
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value));
}

export function getUsers(): User[] {
  return readJson<User[]>(USERS_KEY, []);
}

export function saveUsers(users: User[]): void {
  writeJson(USERS_KEY, users);
}

export function getExpenses(): Expense[] {
  return readJson<Expense[]>(EXPENSES_KEY, []);
}

export function saveExpenses(expenses: Expense[]): void {
  writeJson(EXPENSES_KEY, expenses);
}

export function getSession(): Session | null {
  return readJson<Session | null>(SESSION_KEY, null);
}

export function saveSession(session: Session | null): void {
  if (!session) {
    localStorage.removeItem(SESSION_KEY);
    return;
  }
  writeJson(SESSION_KEY, session);
}

export function getSettings(): AppSettings {
  return { ...DEFAULT_SETTINGS, ...readJson<Partial<AppSettings>>(SETTINGS_KEY, {}) };
}

export function saveSettings(settings: AppSettings): void {
  writeJson(SETTINGS_KEY, settings);
}

// Applies the document theme consistently across dashboard and settings pages.
export function applyTheme(theme: AppSettings["theme"]): void {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
}
