"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

/**
 * Wrapper around next-themes that flips the `class="dark"` on <html> based on
 * the user's preference (or system default). Our globals.css already has the
 * matching `.dark` block, so the toggle is purely presentational.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  );
}
