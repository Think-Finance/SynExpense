import { login, register } from "../auth/session";

export type AuthMode = "login" | "register";

export function mountLogin(root: HTMLElement, onSuccess: () => void | Promise<void>, error = ""): void {
  root.innerHTML = authMarkup("login", error);
  bindAuth(root, onSuccess);
}

export function mountAuthMode(root: HTMLElement, mode: AuthMode, onSuccess: () => void | Promise<void>, error = ""): void {
  root.innerHTML = authMarkup(mode, error);
  bindAuth(root, onSuccess);
}

function authMarkup(mode: AuthMode, error = ""): string {
  const isRegister = mode === "register";
  return `
    <main class="auth-shell">
      <section class="auth-card" aria-labelledby="auth-title">
        <aside class="auth-intro">
          <div>
            <p class="eyebrow">SynExpense</p>
            <h2>Know where<br />your money goes.</h2>
          </div>
          <p>Track spending, see patterns, and stay on top of every dollar.</p>
          <div class="auth-benefits" aria-label="Product benefits">
            <span><b>01</b> Private expense tracking</span>
            <span><b>02</b> Clear monthly insights</span>
          </div>
        </aside>

        <div class="auth-form-side">
          <header class="auth-header">
            <p class="eyebrow">${isRegister ? "Get started" : "Welcome back"}</p>
            <h1 id="auth-title">${isRegister ? "Create your account" : "Sign in to SynExpense"}</h1>
          </header>

          <div class="tabs" role="tablist" aria-label="Authentication options">
            <button class="tab ${!isRegister ? "is-active" : ""}" data-auth-mode="login" type="button" role="tab" aria-selected="${!isRegister}">Sign in</button>
            <button class="tab ${isRegister ? "is-active" : ""}" data-auth-mode="register" type="button" role="tab" aria-selected="${isRegister}">Create account</button>
          </div>

          <form id="auth-form" data-mode="${mode}">
            <div class="auth-field">
              <label for="auth-email">Email</label>
              <div class="email-field">
                <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 6h16v12H4z"/><path d="m4 7 8 6 8-6"/></svg>
                <input id="auth-email" name="email" type="email" autocomplete="email" inputmode="email" placeholder="name@example.com" required />
              </div>
            </div>

            <div class="auth-field">
              <label for="auth-password">Password</label>
              <div class="password-field">
                <input id="auth-password" name="password" type="password" autocomplete="${isRegister ? "new-password" : "current-password"}" placeholder="${isRegister ? "Create a password" : "Enter your password"}" required minlength="6" />
                <button class="password-toggle" type="button" data-password-toggle="auth-password" aria-label="Show password">Show</button>
              </div>
            </div>

            ${isRegister ? `
              <div class="auth-field">
                <label for="auth-confirm-password">Confirm password</label>
                <div class="password-field">
                  <input id="auth-confirm-password" name="confirmPassword" type="password" autocomplete="new-password" placeholder="Repeat your password" required minlength="6" />
                  <button class="password-toggle" type="button" data-password-toggle="auth-confirm-password" aria-label="Show confirmed password">Show</button>
                </div>
              </div>
              <p class="field-hint">Password must contain at least 6 characters.</p>
            ` : ""}

            ${error ? `<p class="error" role="alert">${escapeHtml(error)}</p>` : ""}
            <button class="primary auth-submit" type="submit">${isRegister ? "Create account" : "Sign in"}</button>
          </form>
        </div>
      </section>
    </main>
  `;
}

function bindAuth(root: HTMLElement, onSuccess: () => void | Promise<void>): void {
  root.querySelectorAll<HTMLButtonElement>("[data-auth-mode]").forEach((button) => {
    button.addEventListener("click", () => {
      mountAuthMode(root, button.dataset.authMode as AuthMode, onSuccess);
    });
  });

  root.querySelectorAll<HTMLButtonElement>("[data-password-toggle]").forEach((button) => {
    button.addEventListener("click", () => {
      const inputId = button.dataset.passwordToggle;
      const passwordInput = inputId ? root.querySelector<HTMLInputElement>(`#${inputId}`) : null;
      if (!passwordInput) return;

      const shouldShow = passwordInput.type === "password";
      passwordInput.type = shouldShow ? "text" : "password";
      button.textContent = shouldShow ? "Hide" : "Show";
      button.setAttribute("aria-label", shouldShow ? "Hide password" : "Show password");
      passwordInput.focus();
    });
  });

  const form = root.querySelector<HTMLFormElement>("#auth-form");
  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const mode = form.dataset.mode as AuthMode;
    const submitButton = form.querySelector<HTMLButtonElement>('button[type="submit"]');

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = mode === "register" ? "Creating account…" : "Signing in…";
    }

    try {
      if (mode === "register") {
        const password = String(data.get("password") ?? "");
        const confirmPassword = String(data.get("confirmPassword") ?? "");
        if (password !== confirmPassword) {
          throw new Error("Passwords do not match.");
        }
        await register(String(data.get("email") ?? ""), password);
      } else {
        await login(String(data.get("email") ?? ""), String(data.get("password") ?? ""));
      }
      await onSuccess();
    } catch (error) {
      mountAuthMode(root, mode, onSuccess, error instanceof Error ? error.message : "Something went wrong.");
    }
  });
}

function escapeHtml(unsafe: string): string {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
