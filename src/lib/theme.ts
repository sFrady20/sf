// Shared by the server layout, picker and command palette.

export const THEME_COOKIE = "theme";
export type ThemeMeta = {
  id: string;
  label: string;
  icon: string;
  bg: string;
  fg: string;
  accent: string;
};

//the sensible defaults
export const BASE_THEMES: ThemeMeta[] = [
  {
    id: "light",
    label: "Light",
    icon: "icon-[ri--sun-fill]",
    bg: "oklch(0.96 0.004 67)",
    fg: "oklch(0.27 0 0)",
    accent: "oklch(0.27 0 0)",
  },
  {
    id: "dark",
    label: "Dark",
    icon: "icon-[ri--moon-fill]",
    bg: "oklch(0.205 0 0)",
    fg: "oklch(0.916 0 0)",
    accent: "oklch(0.916 0 0)",
  },
  {
    id: "system",
    label: "System",
    icon: "icon-[ri--computer-fill]",
    bg: "oklch(0.5 0 0)",
    fg: "oklch(0.95 0 0)",
    accent: "oklch(0.7 0 0)",
  },
];

//the expressive ones, with more liberties taken
export const NAMED_THEMES: ThemeMeta[] = [
  {
    id: "alien",
    label: "Alien",
    icon: "icon-[ri--aliens-fill]",
    bg: "oklch(0.17 0.025 185)",
    fg: "oklch(0.76 0.07 180)",
    accent: "oklch(0.76 0.07 180)",
  },
  {
    id: "gold",
    label: "Gold",
    icon: "icon-[ri--vip-crown-fill]",
    bg: "oklch(0.16 0.005 90)",
    fg: "oklch(0.84 0.09 90)",
    accent: "oklch(0.78 0.13 90)",
  },
  {
    id: "matrix",
    label: "Matrix",
    icon: "icon-[ri--terminal-box-fill]",
    bg: "oklch(0.15 0.02 150)",
    fg: "oklch(0.82 0.17 150)",
    accent: "oklch(0.75 0.2 150)",
  },
  {
    id: "night",
    label: "Night",
    icon: "icon-[ri--moon-cloudy-fill]",
    bg: "oklch(0.09 0.035 275)",
    fg: "oklch(0.88 0.03 285)",
    accent: "oklch(0.7 0.12 285)",
  },
  {
    id: "rain",
    label: "Rain",
    icon: "icon-[ri--rainy-fill]",
    bg: "oklch(0.21 0.025 250)",
    fg: "oklch(0.84 0.015 240)",
    accent: "oklch(0.64 0.07 240)",
  },
];

export type Holiday = {
  id: string;
  label: string;
  from: [number, number]; //[month (1-12), day]
  to: [number, number];
};

//holiday windows (all kept within a single month for simple matching)
export const HOLIDAYS: Holiday[] = [
  { id: "valentine", label: "Valentine's", from: [2, 10], to: [2, 14] },
  { id: "independence", label: "Independence Day", from: [7, 1], to: [7, 4] },
  { id: "halloween", label: "Halloween", from: [10, 25], to: [10, 31] },
  { id: "christmas", label: "Christmas", from: [12, 18], to: [12, 26] },
];

export function getHoliday(date: Date): string | null {
  const m = date.getMonth() + 1;
  const d = date.getDate();
  for (const h of HOLIDAYS) {
    if (m === h.from[0] && d >= h.from[1] && d <= h.to[1]) return h.id;
  }
  return null;
}

//literal class names so tailwind's scanner emits every @utility theme
export const THEME_CLASS_NAMES = [
  "theme-light",
  "theme-dark",
  "theme-alien",
  "theme-matrix",
  "theme-night",
  "theme-rain",
  "theme-gold",
  "theme-holiday-valentine",
  "theme-holiday-independence",
  "theme-holiday-halloween",
  "theme-holiday-christmas",
];

//resolves a selection to the theme-* class to apply
export function resolveThemeClass(opts: {
  selection: string;
  date: Date;
  prefersDark: boolean;
}): string {
  const { selection, date, prefersDark } = opts;
  if (selection === "system") {
    const h = getHoliday(date);
    if (h) return `theme-holiday-${h}`;
    return prefersDark ? "theme-dark" : "theme-light";
  }
  return `theme-${selection}`;
}
