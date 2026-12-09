// Chart rendering helpers that convert analytics data into accessible SVG markup.

import type { CategoryTotal, MonthTotal } from "../charts/stats";
import { formatMoney } from "../lib/money";

const PALETTE = [
  "#2563eb",
  "#c45c26",
  "#3b5b8c",
  "#8b3d4a",
  "#6b5b2e",
  "#2f6f6a",
  "#7a4e8c",
  "#4a4a4a",
];

export function renderBarChart(months: MonthTotal[], _currency = "USD"): string {
  const max = Math.max(...months.map((month) => month.total), 1);
  const width = 360;
  const height = 180;
  const padX = 28;
  const padY = 24;
  const chartWidth = width - padX * 2;
  const chartHeight = height - padY * 2;
  const gap = 10;
  const barWidth = (chartWidth - gap * (months.length - 1)) / months.length;

  const bars = months
    .map((month, index) => {
      const barHeight = (month.total / max) * chartHeight;
      const x = padX + index * (barWidth + gap);
      const y = padY + (chartHeight - barHeight);
      return `
        <g>
          <rect class="bar" x="${x}" y="${y}" width="${barWidth}" height="${Math.max(barHeight, 2)}" rx="4" />
          <text class="chart-label" x="${x + barWidth / 2}" y="${height - 6}" text-anchor="middle">${month.label}</text>
        </g>
      `;
    })
    .join("");

  return `
    <svg class="chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Spending by month">
      ${bars}
    </svg>
  `;
}

export function renderCategoryChart(categories: CategoryTotal[], currency = "USD"): string {
  const total = categories.reduce((sum, entry) => sum + entry.total, 0);
  if (total === 0) {
    return `<p class="empty-note">No spending in this range yet.</p>`;
  }

  const size = 180;
  const radius = 68;
  const cx = 90;
  const cy = 90;
  let angle = -Math.PI / 2;

  const slices = categories
    .map((entry, index) => {
      const slice = (entry.total / total) * Math.PI * 2;
      const start = angle;
      angle += slice;
      const large = slice > Math.PI ? 1 : 0;
      const x1 = cx + Math.cos(start) * radius;
      const y1 = cy + Math.sin(start) * radius;
      const x2 = cx + Math.cos(angle) * radius;
      const y2 = cy + Math.sin(angle) * radius;
      const color = PALETTE[index % PALETTE.length];
      return `<path d="M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${large} 1 ${x2} ${y2} Z" fill="${color}"></path>`;
    })
    .join("");

  const legend = categories
    .map((entry, index) => {
      const color = PALETTE[index % PALETTE.length];
      return `
        <li>
          <span class="swatch" style="background:${color}"></span>
          ${entry.category}
          <strong>${formatMoney(entry.total, currency)}</strong>
        </li>
      `;
    })
    .join("");

  return `
    <div class="donut-wrap">
      <svg class="chart donut" viewBox="0 0 ${size} ${size}" role="img" aria-label="Spending by category">
        ${slices}
        <circle cx="${cx}" cy="${cy}" r="38" fill="#f4efe6"></circle>
      </svg>
      <ul class="legend">${legend}</ul>
    </div>
  `;
}
