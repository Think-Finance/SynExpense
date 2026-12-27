// Authentication state: session restoration, registration, login, and logout.

import { createId } from "../lib/id";
import { hashPassword } from "../lib/hash";
import { getSession, getUsers, saveSession, saveUsers } from "../storage/db";
import type { User } from "../types";

export function currentUser(): User | null {
  const session = getSession();
  if (!session) {
    return null;
  }
  return getUsers().find((user) => user.id === session.userId) ?? null;
}

export async function register(email: string, password: string, name = ""): Promise<User> {
  const normalizedEmail = email.trim().toLowerCase();
  const displayName = name.trim();

  if (!normalizedEmail.includes("@")) {
    throw new Error("Enter a valid email.");
  }
  if (password.length < 6) {
    throw new Error("Password must be at least 6 characters.");
  }

  const users = getUsers();
  if (users.some((user) => user.email === normalizedEmail)) {
    throw new Error("An account with that email already exists.");
  }

  const user: User = {
    id: createId(),
    name:
      displayName ||
      normalizedEmail
        .split("@")[0]
        .split(/[._-]+/)
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ") ||
      "SynExpense User",
    email: normalizedEmail,
    passwordHash: await hashPassword(password, normalizedEmail),
  };

  saveUsers([...users, user]);
  saveSession({ userId: user.id });
  return user;
}

export async function login(email: string, password: string): Promise<User> {
  const normalizedEmail = email.trim().toLowerCase();
  const user = getUsers().find((entry) => entry.email === normalizedEmail);
  if (!user) {
    throw new Error("No account found for that email.");
  }

  const passwordHash = await hashPassword(password, normalizedEmail);
  if (passwordHash !== user.passwordHash) {
    throw new Error("Incorrect password.");
  }

  saveSession({ userId: user.id });
  return user;
}

export function logout(): void {
  saveSession(null);
}

export async function restoreSession(): Promise<User | null> {
  return currentUser();
}
