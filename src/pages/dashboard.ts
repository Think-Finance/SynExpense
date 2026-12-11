// Dashboard page: summaries, analytics charts, expense entry, history, and editing UI.

import { categoryTotals, monthlyTotals, thisMonthTotal } from "../charts/stats";
import { addExpense, deleteExpense, updateExpense, type ExpenseDraft } from "../expenses/store";
import { formatMoney, parseAmount } from "../lib/money";
import { fileToReceiptDataUrl } from "../lib/receipt";
import { CATEGORIES, type Category, type Expense, type User } from "../types";
import { categoryIcon, categoryPickerMarkup } from "../lib/categories";
import { renderBarChart, renderCategoryChart } from "../analytics/charts";
import { getSettings } from "../storage/db";

export function mountDashboard(
  root: HTMLElement,
  user: User,
  expenses: Expense[],
  onLogout: () => void | Promise<void>,
  onRefresh: () => void | Promise<void>,
  onNavigate: (destination: "overview" | "expenses" | "insights" | "settings") => void,
): void {
  document.documentElement.classList.toggle("compact-dashboard", getSettings().compactView);
  root.innerHTML = dashboardMarkup(user, expenses);
  bindDashboard(root, user, expenses, onLogout, onRefresh, onNavigate);
}

function dashboardMarkup(user: User, expenses: Expense[]): string {
  const monthTotal = thisMonthTotal(expenses);
  const allTotal = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const months = monthlyTotals(expenses);
  const categories = categoryTotals(expenses);
  const currency = getSettings().currency;

  return `
    <main class="app-shell">
      <aside class="sidebar">
        <div class="brand">S<span>yn</span>Expense</div>
        <nav class="sidebar-nav" aria-label="Main navigation">
          <button class="nav-item is-active" type="button" data-nav="overview"><span>⌂</span>Overview</button>
          <button class="nav-item" type="button" data-nav="expenses"><span>◫</span>Expenses</button>
          <button class="nav-item" type="button" data-nav="insights"><span>◷</span>Insights</button>
          <button class="nav-item" type="button" data-nav="settings"><span>⚙</span>Settings</button>
        </nav>
        <button id="logout" class="logout-button" type="button"><span>↪</span>Sign out</button>
      </aside>

      <section class="dashboard-content">
        <header class="dashboard-header">
          <div>
            <p class="dashboard-kicker">OVERVIEW</p>
            <h1>Good afternoon, ${escapeHtml(firstName(user.name))}</h1>
          </div>
          <div class="header-actions">
            <button class="icon-button" type="button" aria-label="Notifications">♢</button>
            <button class="avatar" type="button" data-nav="settings" aria-label="Open profile settings">${escapeHtml(initials(user.name))}</button>
          </div>
        </header>

        <section class="summary-grid" aria-label="Spending summary">
          <article class="summary-card">
            <div class="summary-heading"><span>This month</span><b class="trend positive">↗</b></div>
            <strong>${formatMoney(monthTotal, currency)}</strong>
            <p>Monthly spending</p>
          </article>
          <article class="summary-card">
            <div class="summary-heading"><span>All time</span><b>◷</b></div>
            <strong>${formatMoney(allTotal, currency)}</strong>
            <p>Total tracked</p>
          </article>
          <article class="summary-card">
            <div class="summary-heading"><span>Entries</span><b>≡</b></div>
            <strong>${expenses.length}</strong>
            <p>Recorded expenses</p>
          </article>
        </section>

        <section class="dashboard-grid">
          <article class="dashboard-panel chart-panel">
            <div class="panel-heading">
              <div><p>SPENDING</p><h2>Last 6 months</h2></div>
              <button class="more-button" type="button" aria-label="Chart options">•••</button>
            </div>
            ${renderBarChart(months, currency)}
          </article>

          <article class="dashboard-panel category-panel">
            <div class="panel-heading">
              <div><p>CATEGORIES</p><h2>By category</h2></div>
              <button class="more-button" type="button" aria-label="Chart options">•••</button>
            </div>
            ${renderCategoryChart(categories, currency)}
          </article>
        </section>

        <section class="dashboard-grid dashboard-bottom">
          <article class="dashboard-panel expense-form-panel">
            <div class="panel-heading">
              <div>
                <p>NEW ENTRY</p>
                <h2>Add expense</h2>
              </div>
            </div>
            <form id="expense-form">
              <div class="expense-row">
                <label class="field">Amount
                  <span class="amount-input">
                    <span class="currency-prefix">${escapeHtml(currencySymbol(currency))}</span>
                    <input name="amount" type="number" min="0.01" step="0.01" placeholder="0.00" inputmode="decimal" required autocomplete="off" />
                  </span>
                </label>
                <label class="field">Date
                  <input name="date" type="date" required value="${today()}" />
                </label>
              </div>
              <label class="field">Description
                <input name="description" maxlength="80" required placeholder="Coffee, groceries, train ticket…" />
              </label>
              ${categoryPickerMarkup("category")}
              <label class="receipt-picker">
                <input name="receipt" type="file" accept="image/*" />
                <span class="receipt-picker-icon" aria-hidden="true">+</span>
                <span class="receipt-picker-copy">
                  <strong>Add receipt</strong>
                  <span class="receipt-picker-hint">Optional image, PNG or JPG</span>
                </span>
              </label>
              <p id="form-error" class="error hidden" role="alert"></p>
              <button class="primary save-expense" type="submit">Add expense</button>
            </form>
          </article>

          <article class="dashboard-panel history-panel">
            <div class="panel-heading history-heading">
              <div><p>ACTIVITY</p><h2>Recent expenses</h2></div>
            </div>
            <div class="category-filter" role="group" aria-label="Filter by category">
              <button class="filter-chip is-active" type="button" data-filter="" aria-pressed="true">All</button>
              ${CATEGORIES.map((category) => `
                <button class="filter-chip" type="button" data-filter="${category}" aria-pressed="false" title="${category}">
                  ${categoryIcon(category)}<span>${category}</span>
                </button>
              `).join("")}
            </div>
            <div id="expense-list" class="expense-list">${expenseListMarkup(expenses, currency)}</div>
          </article>
        </section>
      </section>
      <nav class="mobile-nav" aria-label="Mobile navigation">
        <button class="mobile-nav-item is-active" type="button" data-nav="overview"><span>⌂</span>Overview</button>
        <button class="mobile-nav-item" type="button" data-nav="expenses"><span>◫</span>Expenses</button>
        <button class="mobile-nav-item" type="button" data-nav="insights"><span>◷</span>Insights</button>
        <button class="mobile-nav-item" type="button" data-nav="settings"><span>⚙</span>Settings</button>
      </nav>
    </main>

    <dialog id="edit-dialog">
      <form id="edit-form" method="dialog">
        <h2>Edit expense</h2>
        <input type="hidden" name="id" />
        <div class="expense-row">
          <label>Amount<input name="amount" type="number" min="0.01" step="0.01" required /></label>
          <label>Date<input name="date" type="date" required /></label>
        </div>
        <label>Description<input name="description" maxlength="80" required /></label>
        ${categoryPickerMarkup("category")}
        <label>Replace receipt<input name="receipt" type="file" accept="image/*" /></label>
        <p id="edit-error" class="error hidden"></p>
        <div class="actions"><button value="cancel" class="ghost" type="button" id="edit-cancel">Cancel</button><button class="primary" value="save">Save changes</button></div>
      </form>
    </dialog>

    <dialog id="receipt-dialog"><form method="dialog" class="receipt-view"><img id="receipt-image" alt="Receipt" /><button class="ghost" value="close">Close</button></form></dialog>
  `;
}

function bindDashboard(root: HTMLElement, user: User, expenses: Expense[], onLogout: () => void | Promise<void>, onRefresh: () => void | Promise<void>, onNavigate: (destination: "overview" | "expenses" | "insights" | "settings") => void): void {
  root.querySelector("#logout")?.addEventListener("click", () => void onLogout());
  root.querySelector(".icon-button")?.addEventListener("click", () => {
    const enabled = getSettings().notifications;
    window.alert(enabled ? "You’re all caught up." : "Notifications are turned off in Settings.");
  });

  const list = root.querySelector<HTMLElement>("#expense-list");
  root.querySelector(".category-filter")?.addEventListener("click", (event) => {
    const chip = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-filter]");
    if (!chip) return;
    const category = chip.dataset.filter ?? "";
    root.querySelectorAll<HTMLButtonElement>(".filter-chip").forEach((button) => {
      const active = button === chip;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    list?.querySelectorAll<HTMLElement>(".expense").forEach((item) => {
      item.hidden = Boolean(category) && item.dataset.category !== category;
    });
  });

  const form = root.querySelector<HTMLFormElement>("#expense-form");
  const receiptInput = form?.querySelector<HTMLInputElement>('input[name="receipt"]');
  const receiptHint = form?.querySelector(".receipt-picker-hint");
  receiptInput?.addEventListener("change", () => {
    const file = receiptInput.files?.[0];
    if (receiptHint) {
      receiptHint.textContent = file ? file.name : "Optional image, PNG or JPG";
    }
    form?.querySelector(".receipt-picker")?.classList.toggle("has-file", Boolean(file));
  });
  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const errorNode = root.querySelector("#form-error");
    try {
      addExpense(user.id, await draftFromForm(new FormData(form)));
      await onRefresh();
    } catch (error) {
      showError(errorNode, error);
    }
  });

  list?.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-action]");
    const item = (event.target as HTMLElement).closest<HTMLElement>(".expense");
    if (!button || !item) return;
    const expense = expenses.find((entry) => entry.id === item.dataset.id);
    if (!expense) return;

    if (button.dataset.action === "delete" && confirm(`Delete “${expense.description}”?`)) {
      deleteExpense(user.id, expense.id);
      void onRefresh();
    } else if (button.dataset.action === "receipt" && expense.receiptDataUrl) {
      const dialog = root.querySelector<HTMLDialogElement>("#receipt-dialog");
      const image = root.querySelector<HTMLImageElement>("#receipt-image");
      if (dialog && image) { image.src = expense.receiptDataUrl; dialog.showModal(); }
    } else if (button.dataset.action === "edit") {
      openEditDialog(root, user, expense, onRefresh);
    }
  });

  root.querySelectorAll<HTMLButtonElement>("[data-nav]").forEach((button) => {
    button.addEventListener("click", () => {
      const destination = button.dataset.nav as "overview" | "expenses" | "insights" | "settings";
      root.querySelectorAll<HTMLButtonElement>("[data-nav]").forEach((item) => {
        if (item.classList.contains("avatar")) return;
        item.classList.toggle("is-active", item.dataset.nav === destination);
      });

      if (destination === "settings") {
        onNavigate("settings");
      } else if (destination === "expenses") {
        root.querySelector(".dashboard-bottom")?.scrollIntoView({ behavior: "smooth" });
      } else if (destination === "insights") {
        root.querySelector(".dashboard-grid")?.scrollIntoView({ behavior: "smooth" });
      } else {
        root.querySelector(".dashboard-header")?.scrollIntoView({ behavior: "smooth" });
      }
    });
  });
}

function openEditDialog(root: HTMLElement, user: User, expense: Expense, onRefresh: () => void | Promise<void>): void {
  const dialog = root.querySelector<HTMLDialogElement>("#edit-dialog");
  const form = root.querySelector<HTMLFormElement>("#edit-form");
  if (!dialog || !form) return;

  (form.elements.namedItem("id") as HTMLInputElement).value = expense.id;
  (form.elements.namedItem("amount") as HTMLInputElement).value = String(expense.amount);
  (form.elements.namedItem("date") as HTMLInputElement).value = expense.date;
  (form.elements.namedItem("description") as HTMLInputElement).value = expense.description;
  form.querySelectorAll<HTMLInputElement>('input[name="category"]').forEach((input) => {
    input.checked = input.value === expense.category;
  });
  (form.elements.namedItem("receipt") as HTMLInputElement).value = "";
  form.dataset.existingReceipt = expense.receiptDataUrl ?? "";
  dialog.showModal();

  root.querySelector("#edit-cancel")?.addEventListener("click", () => dialog.close(), { once: true });
  form.onsubmit = async (event) => {
    event.preventDefault();
    const errorNode = root.querySelector("#edit-error");
    try {
      const draft = await draftFromForm(new FormData(form), form.dataset.existingReceipt);
      updateExpense(user.id, expense.id, draft);
      dialog.close();
      await onRefresh();
    } catch (error) { showError(errorNode, error); }
  };
}

async function draftFromForm(data: FormData, existingReceipt?: string): Promise<ExpenseDraft> {
  const amount = parseAmount(String(data.get("amount") ?? ""));
  if (amount === null) throw new Error("Invalid amount.");
  const date = String(data.get("date") ?? "").trim();
  if (!date) throw new Error("Date is required.");
  const description = String(data.get("description") ?? "").trim();
  if (!description) throw new Error("Description is required.");
  const category = String(data.get("category") ?? "").trim();
  if (!CATEGORIES.includes(category as Category)) throw new Error("Invalid category.");

  let receipt = existingReceipt;
  const file = data.get("receipt") as File | null;
  if (file && file.size > 0) {
    if (!file.type.startsWith("image/")) throw new Error("Receipt must be an image.");
    receipt = await fileToReceiptDataUrl(file);
  }
  return { amount, date, description, category: category as Category, receiptDataUrl: receipt };
}

function expenseListMarkup(expenses: Expense[], currency: string): string {
  if (!expenses.length) return `<div class="empty-note"><b>No expenses yet</b><span>Add your first expense to get started.</span></div>`;
  return expenses.map((expense) => `
    <article class="expense" data-id="${expense.id}" data-category="${expense.category}">
      <div class="expense-icon" title="${expense.category}">${categoryIcon(expense.category)}</div>
      <div class="expense-details"><strong>${escapeHtml(expense.description)}</strong><span>${expense.category} · ${expense.date}</span></div>
      <div class="expense-meta"><strong>${formatMoney(expense.amount, currency)}</strong><div><button class="link" data-action="${expense.receiptDataUrl ? "receipt" : "edit"}" type="button">${expense.receiptDataUrl ? "Receipt" : "Edit"}</button>${expense.receiptDataUrl ? `<button class="link" data-action="edit" type="button">Edit</button>` : ""}<button class="link danger" data-action="delete" type="button">Delete</button></div></div>
    </article>
  `).join("");
}

function currencySymbol(currency: string): string {
  const part = new Intl.NumberFormat(undefined, { style: "currency", currency }).formatToParts(0).find((entry) => entry.type === "currency");
  return part?.value ?? currency;
}
function showError(node: Element | null, error: unknown): void { if (!node) return; node.textContent = error instanceof Error ? error.message : String(error); node.classList.remove("hidden"); }
function escapeHtml(value: string): string { return value.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;"); }
function firstName(name: string): string { return name.trim().split(/\s+/)[0] || "there"; }
function initials(name: string): string { return name.trim().split(/\s+/).slice(0,2).map((part) => part[0]?.toUpperCase()).join("") || "SE"; }
function today(): string { return new Date().toISOString().split("T")[0]; }
