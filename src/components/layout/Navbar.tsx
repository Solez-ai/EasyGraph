// /src/components/layout/Navbar.tsx
// Top navigation bar with brand, global search, and utility controls.
// This exists to provide consistent navigation and quick access actions.
// RELEVANT FILES: src/app/layout.tsx, src/components/ui/ThemeToggle.tsx, src/app/settings/page.tsx
import Link from "next/link";
import ThemeToggle from "@/components/ui/ThemeToggle";

export default function Navbar() {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-200 bg-white/80 backdrop-blur dark:border-zinc-800 dark:bg-black/60">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-4 px-6">
        <Link href="/" className="text-base font-semibold tracking-tight">
          EasyGraph
        </Link>
        <div className="ml-auto flex items-center gap-3">
          <div className="hidden sm:block">
            <input
              type="search"
              placeholder="Search projects…"
              className="h-9 w-64 rounded-md border border-zinc-300 bg-white px-3 text-sm outline-none placeholder:text-zinc-400 focus:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-600"
              aria-label="Search projects"
            />
          </div>
          <ThemeToggle />
          <Link
            href="/settings"
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
          >
            Settings
          </Link>
        </div>
      </div>
    </header>
  );
}


