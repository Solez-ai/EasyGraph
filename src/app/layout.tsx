// /src/app/layout.tsx
// Root application layout that renders global providers, navbar, FAB, and page shell.
// This exists to provide a consistent app shell and theming across all routes.
// RELEVANT FILES: src/components/layout/Navbar.tsx, src/components/ui/Fab.tsx, src/lib/state/ThemeProvider.tsx
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Fab from "@/components/ui/Fab";
import { ThemeProvider } from "@/lib/state/ThemeProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "EasyGraph",
  description: "Privacy-first, AI-assisted data visualization.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <ThemeProvider>
          <div className="min-h-screen bg-white text-black dark:bg-black dark:text-zinc-100">
            <a
              href="#main"
              className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:rounded-md focus:bg-blue-600 focus:px-3 focus:py-1.5 focus:text-sm focus:text-white"
            >
              Skip to content
            </a>
            <Navbar />
            <main id="main" className="mx-auto w-full max-w-7xl px-6 py-6">
              {children}
            </main>
            <Fab asChild>
              <Link href="/new" aria-label="Create New Chart">
                +
              </Link>
            </Fab>
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
