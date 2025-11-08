// /src/components/ui/Fab.tsx
// Floating action button shown on all pages for quick chart creation.
// This exists to provide a persistent entry point to start new charts.
// RELEVANT FILES: src/app/layout.tsx, src/app/new/page.tsx, src/components/layout/Navbar.tsx
import { PropsWithChildren, ReactElement, cloneElement } from "react";

type FabProps = PropsWithChildren<{
  asChild?: boolean;
}>;

export default function Fab({ asChild = false, children }: FabProps) {
  const base =
    "fixed bottom-6 right-6 z-40 inline-flex h-12 w-12 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg transition-colors hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 dark:focus:ring-offset-black";

  if (asChild && children && typeof children !== "string") {
    const child = children as ReactElement;
    return cloneElement(child, {
      className: `${child.props?.className ?? ""} ${base}`.trim(),
    });
  }

  return <button className={base}>{children}</button>;
}


