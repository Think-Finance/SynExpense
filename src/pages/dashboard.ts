// Dashboard page: summaries, analytics charts, expense entry, history, and editing UI.

// Central imports keep expense persistence, rendering, and settings dependencies visible here.

import { categoryTotals, monthlyTotals, thisMonthTotal } from "../charts/stats";
import { addExpense, deleteExpense, updateExpense, type ExpenseDraft } from "../expenses/store";
import { formatMoney, parseAmount } from "../lib/money";
import { fileToReceiptDataUrl } from "../lib/receipt";
import { CATEGORIES, type Category, type Expense, type User } from "../types";
import { categoryIcon, categoryPickerMarkup } from "../lib/categories";
import { renderBarChart, renderCategoryChart } from "../analytics/charts";
import { applyTheme, getSettings, saveSettings } from "../storage/db";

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
  // Derive all summary values before rendering so calculations stay isolated from DOM binding.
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
            <button class="icon-button theme-toggle" type="button" aria-label="${getSettings().theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}" title="Toggle dark mode"><span aria-hidden="true">${getSettings().theme === "dark" ? "☀" : "☾"}</span></button>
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
            <div class="expense-search-wrap">
              <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"></circle><path d="m16 16 4 4"></path></svg>
              <input id="expense-search" type="search" placeholder="Search expenses" aria-label="Search recent expenses" autocomplete="off" />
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
        <p id="edit-error" class="error hidden" role="alert"></p>
        <div class="actions"><button value="cancel" class="ghost" type="button" id="edit-cancel">Cancel</button><button class="primary" value="save" type="submit">Save changes</button></div>
      </form>
    </dialog>

    <dialog id="delete-dialog">
      <form id="delete-form" class="delete-dialog-form">
        <h2>Delete expense?</h2>
        <p id="delete-message">This expense will be permanently removed.</p>
        <p id="delete-error" class="error hidden" role="alert"></p>
        <div class="actions"><button class="ghost" type="button" id="delete-cancel">Cancel</button><button class="danger-button" type="submit">Delete expense</button></div>
      </form>
    </dialog>

    <dialog id="receipt-dialog"><form method="dialog" class="receipt-view"><img id="receipt-image" alt="Receipt" /><button class="ghost" value="close">Close</button></form></dialog>
  `;
}

function bindDashboard(root: HTMLElement, user: User, expenses: Expense[], onLogout: () => void | Promise<void>, onRefresh: () => void | Promise<void>, onNavigate: (destination: "overview" | "expenses" | "insights" | "settings") => void): void {
  // Sidebar and header actions use delegated DOM queries, since mountDashboard owns this page instance.
  root.querySelector("#logout")?.addEventListener("click", () => void onLogout());
  root.querySelector(".icon-button")?.addEventListener("click", () => {
    const enabled = getSettings().notifications;
    window.alert(enabled ? "You’re all caught up." : "Notifications are turned off in Settings.");
  });

  const list = root.querySelector<HTMLElement>("#expense-list");
  const searchInput = root.querySelector<HTMLInputElement>("#expense-search");
  // data-search is normalized at render time, so filtering remains fast and independent of the visible text.
  searchInput?.addEventListener("input", () => {
    const query = searchInput.value.trim().toLowerCase();
    let visibleCount = 0;
    list?.querySelectorAll<HTMLElement>(".expense").forEach((item) => {
      const matches = (item.dataset.search ?? "").includes(query);
      item.hidden = !matches;
      if (matches) visibleCount += 1;
    });

    const emptySearch = list?.querySelector<HTMLElement>(".search-empty");
    if (emptySearch) emptySearch.hidden = visibleCount > 0 || query.length === 0;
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
    // Resolve the enclosing expense before dispatching receipt, edit, or delete actions.
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-action]");
    const item = (event.target as HTMLElement).closest<HTMLElement>(".expense");
    if (!button || !item) return;
    const expense = expenses.find((entry) => entry.id === item.dataset.id);
    if (!expense) return;

    if (button.dataset.action === "delete") {
      openDeleteDialog(root, user, expense, onRefresh);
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

  root.querySelector(".theme-toggle")?.addEventListener("click", (event) => {
    const current = getSettings();
    const nextTheme = current.theme === "dark" ? "light" : "dark";
    saveSettings({ ...current, theme: nextTheme });
    applyTheme(nextTheme);

    const button = event.currentTarget as HTMLButtonElement;
    button.innerHTML = `<span aria-hidden="true">${nextTheme === "dark" ? "☀" : "☾"}</span>`;
    button.setAttribute("aria-label", nextTheme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  });
}

function openEditDialog(root: HTMLElement, user: User, expense: Expense, onRefresh: () => void | Promise<void>): void {
  // Populate the shared edit dialog from the selected expense before opening it.
  const dialog = root.querySelector<HTMLDialogElement>("#edit-dialog");
  const form = root.querySelector<HTMLFormElement>("#edit-form");
  if (!dialog || !form) return;

  const errorNode = root.querySelector("#edit-error");
  if (errorNode) {
    errorNode.textContent = "";
    errorNode.classList.add("hidden");
  }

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

function openDeleteDialog(root: HTMLElement, user: User, expense: Expense, onRefresh: () => void | Promise<void>): void {
  // Keep deletion behind a confirmation dialog and only refresh the dashboard after persistence succeeds.
  const dialog = root.querySelector<HTMLDialogElement>("#delete-dialog");
  const form = root.querySelector<HTMLFormElement>("#delete-form");
  const message = root.querySelector("#delete-message");
  const errorNode = root.querySelector("#delete-error");
  if (!dialog || !form || !message) return;

  message.textContent = `Delete “${expense.description}”? This cannot be undone.`;
  if (errorNode) {
    errorNode.textContent = "";
    errorNode.classList.add("hidden");
  }
  dialog.showModal();

  root.querySelector("#delete-cancel")?.addEventListener("click", () => dialog.close(), { once: true });
  form.onsubmit = async (event) => {
    event.preventDefault();
    try {
      deleteExpense(user.id, expense.id);
      dialog.close();
      await onRefresh();
    } catch (error) {
      showError(errorNode, error);
    }
  };
}

async function draftFromForm(data: FormData, existingReceipt?: string): Promise<ExpenseDraft> {
  // Validate scalar fields first, then process an optional replacement receipt image.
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
  // Escape user-visible values and include a hidden no-results state for live search feedback.
  if (!expenses.length) return `<div class="empty-note"><b>No expenses yet</b><span>Add your first expense to get started.</span></div><div class="search-empty" hidden><b>No matching expenses</b><span>Try a different description, category, date, or amount.</span></div>`;
  return expenses.map((expense) => `
    <article class="expense" data-id="${expense.id}" data-category="${expense.category}" data-search="${escapeHtml(`${expense.description} ${expense.category} ${expense.date} ${formatExpenseDate(expense.date)} ${formatMoney(expense.amount, currency)}`.toLowerCase())}">
      <div class="expense-icon" title="${expense.category}">${categoryIcon(expense.category)}</div>
      <div class="expense-details">
        <strong>${escapeHtml(expense.description)}</strong>
        <span>${expense.category} · ${formatExpenseDate(expense.date)}</span>
      </div>
      <div class="expense-meta">
        <strong>${formatMoney(expense.amount, currency)}</strong>
        <div class="expense-actions">
          ${expense.receiptDataUrl ? `<button class="expense-action" data-action="receipt" type="button" aria-label="View receipt for ${escapeHtml(expense.description)}"><span aria-hidden="true">◎</span><span>Receipt</span></button>` : ""}
          <button class="expense-action" data-action="edit" type="button" aria-label="Edit ${escapeHtml(expense.description)}"><span aria-hidden="true">✎</span><span>Edit</span></button>
          <button class="expense-action danger" data-action="delete" type="button" aria-label="Delete ${escapeHtml(expense.description)}"><span aria-hidden="true">×</span><span>Delete</span></button>
        </div>
      </div>
    </article>
  `).join("") + `<div class="search-empty" hidden><b>No matching expenses</b><span>Try a different description, category, date, or amount.</span></div>`;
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
// Format row dates once: today's entry is labeled "Today", while older entries include calendar details.
function formatExpenseDate(value: string): string {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  if (value === today()) return "Today";
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: date.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined }).format(date);
}
