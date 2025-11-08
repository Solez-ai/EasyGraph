// /src/components/ui/ThemeToggle.tsx
// Small button to toggle light/dark theme using ThemeProvider context.
// This exists to let users switch themes regardless of OS preference.
// RELEVANT FILES: src/lib/state/ThemeProvider.tsx, src/app/layout.tsx, src/components/layout/Navbar.tsx
import { useTheme } from "@/lib/state/ThemeProvider";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle theme"
      className="h-9 w-9 rounded-md border border-zinc-300 text-sm hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
      title="Toggle theme"
    >
      {theme === "dark" ? "🌙" : "☀️"}
    </button>
  );
}


