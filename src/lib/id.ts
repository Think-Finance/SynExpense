// Identifier utility that generates unique IDs for browser-created records.

export function createId(): string {
  return crypto.randomUUID();
}
