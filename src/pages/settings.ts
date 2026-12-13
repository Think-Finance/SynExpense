// User settings page for currency, preferences, account details, and support.

import { applyTheme, getSettings, saveSettings } from "../storage/db";
import { CURRENCIES, type AppSettings, type Currency, type User } from "../types";

export function mountSettings(
  root: HTMLElement,
  user: User,
  onBack: () => void | Promise<void>,
): void {
  // Read appearance and preference values once, then render checked options and selected currency.
  const settings = getSettings();
  applyViewMode(settings.compactView);
  applyTheme(settings.theme);
  root.innerHTML = `
    <main class="app-shell settings-layout">
      <aside class="sidebar">
        <div class="brand">S<span>yn</span>Expense</div>
        <nav class="sidebar-nav" aria-label="Main navigation">
          <button class="nav-item" type="button" data-settings-back><span>⌂</span>Overview</button>
          <button class="nav-item" type="button" data-settings-back><span>◫</span>Expenses</button>
          <button class="nav-item" type="button" data-settings-back><span>◷</span>Insights</button>
        </nav>
      </aside>

      <section class="settings-content">
        <header class="dashboard-header">
          <div>
            <p class="dashboard-kicker">PREFERENCES</p>
            <h1>
          </div>
          <button class="settings-back" type="button" data-settings-back>← Back to dashboard</button>
        </header>

        <div class="settings-grid">
          <section class="settings-card">
            <div class="settings-card-heading">
              <span class="settings-icon">◉</span>
              <div><h2>Currency</h2><p>Choose how amounts are displayed.</p></div>
            </div>
            <form id="currency-form">
              <label for="currency">Display currency</label>
              <select id="currency" name="currency">
                ${CURRENCIES.map((currency) => `<option value="${currency}" ${settings.currency === currency ? "selected" : ""}>${currencyName(currency)} (${currency})</option>`).join("")}
              </select>
              <p class="settings-note">This changes display formatting. Expenses are not converted between currencies yet.</p>
            </form>
          </section>

          <section class="settings-card">
            <div class="settings-card-heading">
              <span class="settings-icon">≡</span>
              <div><h2>Preferences</h2><p>Customize your SynExpense workspace.</p></div>
            </div>
            <div class="setting-row">
              <div><strong>Notifications</strong><span>Show spending reminders and updates.</span></div>
              <label class="switch"><input id="notifications" type="checkbox" ${settings.notifications ? "checked" : ""}><span></span></label>
            </div>
            <div class="setting-row">
              <div><strong>Dark mode</strong><span>Switch to dark mode.</span></div>
              <label class="switch"><input id="theme-mode" type="checkbox" ${settings.theme === "dark" ? "checked" : ""}><span></span></label>
            </div>
          </section>

          <section class="settings-card">
            <div class="settings-card-heading">
              <span class="settings-icon">◎</span>
              <div><h2>Account</h2><p>Your local SynExpense profile.</p></div>
            </div>
            <dl class="account-details">
              <div><dt>Name</dt><dd>${escapeHtml(user.name)}</dd></div>
              <div><dt>Email</dt><dd>${escapeHtml(user.email)}</dd></div>
            </dl>
          </section>

          <section class="settings-card support-card">
            <div class="settings-card-heading">
              <span class="settings-icon">?</span>
              <div><h2>Help & support</h2><p>Get help or share feedback.</p></div>
            </div>
            <div class="support-actions">
              <button class="support-button" type="button" id="open-guide">Product guide</button>
              <a class="support-button" href="mailto:support@synexpense.app">Contact support</a>
            </div>
          </section>
        </div>

        <p id="settings-status" class="settings-status" role="status"></p>
      </section>
    </main>

    <dialog id="guide-dialog">
      <form method="dialog" class="guide-dialog">
        <h2>SynExpense quick guide</h2>
        <ol>
          <li>Track expenses from the dashboard form.</li>
          <li>Use category filters to review activity.</li>
          <li>Open charts to understand monthly and category spending.</li>
          <li>Visit settings to personalize currency and preferences.</li>
        </ol>
        <button class="primary" value="close">Got it</button>
      </form>
    </dialog>
  `;

  bindSettings(root, onBack);
}

function bindSettings(root: HTMLElement, onBack: () => void | Promise<void>): void {
  // All sidebar/back controls return to the dashboard renderer, which remounts with saved settings.
  root.querySelectorAll("[data-settings-back]").forEach((button) => {
    button.addEventListener("click", () => void onBack());
  });

  const status = root.querySelector<HTMLElement>("#settings-status");
  const save = (partial: Partial<AppSettings>) => {
    // Merge a partial update into current settings so unrelated preferences are never lost.
    const current = getSettings();
    const next: AppSettings = { ...current, ...partial };
    saveSettings(next);
    applyViewMode(next.compactView);
    applyTheme(next.theme);
    if (status) {
      status.textContent = "Settings saved.";
      status.classList.add("is-visible");
      window.setTimeout(() => status.classList.remove("is-visible"), 2200);
    }
  };

  root.querySelector<HTMLSelectElement>("#currency")?.addEventListener("change", (event) => {
    save({ currency: (event.currentTarget as HTMLSelectElement).value as Currency });
  });

  root.querySelector<HTMLInputElement>("#compact-view")?.addEventListener("change", (event) => {
    save({ compactView: (event.currentTarget as HTMLInputElement).checked });
  });

  root.querySelector<HTMLInputElement>("#notifications")?.addEventListener("change", (event) => {
    save({ notifications: (event.currentTarget as HTMLInputElement).checked });
  });

  root.querySelector<HTMLInputElement>("#theme-mode")?.addEventListener("change", (event) => {
    save({ theme: (event.currentTarget as HTMLInputElement).checked ? "dark" : "light" });
  });

  root.querySelector("#open-guide")?.addEventListener("click", () => {
    root.querySelector<HTMLDialogElement>("#guide-dialog")?.showModal();
  });

  applyViewMode(getSettings().compactView);
}

function applyViewMode(compact: boolean): void {
  document.documentElement.classList.toggle("compact-dashboard", compact);
}

function currencyName(currency: Currency): string {
  const names: Record<Currency, string> = {
    USD: "US Dollar", EUR: "Euro", GBP: "British Pound", CAD: "Canadian Dollar",
    AUD: "Australian Dollar", JPY: "Japanese Yen", INR: "Indian Rupee", NGN: "Nigerian Naira",
  };
  return names[currency];
}

function escapeHtml(value: string): string {
  return value.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;");
}
