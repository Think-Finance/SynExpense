// Category icons and picker markup shared by expense forms and history.

import { CATEGORIES, type Category } from "../types";

const ICON = `viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"`;

export const CATEGORY_ICONS: Record<Category, string> = {
  Food: `<svg ${ICON} aria-hidden="true"><path d="M8 3v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V3"/><path d="M6 13v8"/><path d="M16 3v18"/><path d="M16 3h1.5a3.5 3.5 0 0 1 0 7H16"/></svg>`,
  Transport: `<svg ${ICON} aria-hidden="true"><rect x="4" y="8" width="16" height="9" rx="2"/><path d="M7 8V7a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1"/><path d="M7 17v2"/><path d="M17 17v2"/><circle cx="8" cy="12.5" r=".6" fill="currentColor"/><circle cx="16" cy="12.5" r=".6" fill="currentColor"/></svg>`,
  Housing: `<svg ${ICON} aria-hidden="true"><path d="m4 11 8-7 8 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-6h4v6"/></svg>`,
  Utilities: `<svg ${ICON} aria-hidden="true"><path d="M13 3 6 13h6l-1 8 7-10h-6z"/></svg>`,
  Health: `<svg ${ICON} aria-hidden="true"><path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 5.6-7 10-7 10z"/></svg>`,
  Entertainment: `<svg ${ICON} aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="m10 10 5 2.5-5 2.5z"/></svg>`,
  Shopping: `<svg ${ICON} aria-hidden="true"><path d="M6 8h12l-1 12H7L6 8z"/><path d="M9 8V7a3 3 0 0 1 6 0v1"/></svg>`,
  Other: `<svg ${ICON} aria-hidden="true"><circle cx="6" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="18" cy="12" r="1.4" fill="currentColor" stroke="none"/></svg>`,
};

export function categoryIcon(category: Category): string {
  return CATEGORY_ICONS[category];
}

export function categoryPickerMarkup(name: string, selected: Category = "Food"): string {
  return `
    <fieldset class="category-field">
      <legend>Category</legend>
      <div class="category-picker" role="radiogroup" aria-label="Category">
        ${CATEGORIES.map((category) => `
          <label class="category-option">
            <input type="radio" name="${name}" value="${category}" ${category === selected ? "checked" : ""} />
            ${CATEGORY_ICONS[category]}
            <span>${category}</span>
          </label>
        `).join("")}
      </div>
    </fieldset>
  `;
}
