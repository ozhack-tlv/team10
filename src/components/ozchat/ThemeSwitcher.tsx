"use client";

import { useState } from "react";
import { ChevronDown, Palette } from "lucide-react";

// Each id matches an html[data-theme="..."] block in src/app/globals.css
// and the list in the script in src/app/layout.tsx.
export const THEMES = [
  { id: "classic", label: "בהיר קלאסי", swatch: "#0b8571" },
  { id: "dark", label: "מצב כהה", swatch: "#0e1218" },
  { id: "ocean", label: "אוקיינוס", swatch: "#0a6c9c" },
  { id: "forest", label: "יער", swatch: "#1f7a45" },
  { id: "sunset", label: "שקיעה", swatch: "#c2410c" },
] as const;

type ThemeId = (typeof THEMES)[number]["id"];
const STORAGE_KEY = "ozchat-theme";

function currentTheme(): ThemeId {
  if (typeof document === "undefined") return "classic";
  const t = document.documentElement.dataset.theme;
  return THEMES.some((x) => x.id === t) ? (t as ThemeId) : "classic";
}

/** the current theme and a function that changes it (saved in this browser) */
export function useTheme() {
  const [theme, setTheme] = useState<ThemeId>(currentTheme);

  function choose(next: ThemeId) {
    const root = document.documentElement;
    root.classList.add("theme-switching");
    root.dataset.theme = next;
    window.setTimeout(() => root.classList.remove("theme-switching"), 350);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // storage blocked: the theme still applies for this visit
    }
    setTheme(next);
  }

  return { theme, choose };
}

/** compact dropdown fixed to the bottom-left corner (used on the login screen) */
export function ThemeSwitcher() {
  const { theme, choose } = useTheme();
  const swatch = THEMES.find((t) => t.id === theme)?.swatch;

  return (
    <label className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-full border border-slate-200 bg-surface py-1.5 pe-2 ps-3 text-sm font-semibold text-slate-700 shadow-card-hover transition hover:border-brand/50">
      <Palette size={16} className="text-brand" aria-hidden />
      <span className="h-3 w-3 shrink-0 rounded-full ring-2 ring-slate-200" style={{ background: swatch }} aria-hidden />
      <span className="sr-only">ערכת נושא</span>
      <span className="relative flex items-center">
        <select
          value={theme}
          onChange={(e) => choose(e.target.value as ThemeId)}
          aria-label="ערכת נושא"
          className="cursor-pointer appearance-none bg-transparent pe-5 outline-none"
        >
          {THEMES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
        <ChevronDown size={14} className="pointer-events-none absolute end-0 text-slate-400" />
      </span>
    </label>
  );
}
