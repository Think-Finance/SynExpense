// Clean application shell: session routing between login, dashboard, and settings pages.

import { logout, restoreSession } from "../auth/session";
import { listExpenses } from "../expenses/store";
import { mountDashboard } from "../pages/dashboard";
import { mountLogin } from "../pages/login";
import { mountSettings } from "../pages/settings";

export function mount(root: HTMLElement): void {
  void render(root);
}

async function render(root: HTMLElement): Promise<void> {
  root.innerHTML = `<main class="auth-shell"><p class="lede">Loading your workspace…</p></main>`;

  const user = await restoreSession();
  if (!user) {
    mountLogin(root, () => render(root));
    return;
  }

  try {
    const expenses = listExpenses(user.id);
    mountDashboard(
      root,
      user,
      expenses,
      async () => {
        await logout();
        await render(root);
      },
      () => render(root),
      (destination) => {
        if (destination === "settings") {
          mountSettings(root, user, () => render(root));
        }
      },
    );
  } catch (error) {
    mountLogin(
      root,
      () => render(root),
      error instanceof Error ? error.message : "Could not load your workspace.",
    );
  }
}
