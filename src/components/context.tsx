"use client";

import { createContext, useContext } from "react";
import type { PickerOptions } from "@/lib/queries";
import type { EntityName } from "@/lib/entities";

export type SettingsLite = {
  currency: string;
  locale: string;
  defaultHourlyRate: number;
  taxRate: number;
  taxEnabled: boolean;
  taxName: string;
  theme: string;
  businessName: string;
};

export type OpenEntityOptions = {
  /** Existing row — presence switches the form to edit mode. */
  record?: Record<string, unknown> | null;
  /** Pre-filled values for a new record (e.g. the project you came from). */
  defaults?: Record<string, unknown>;
  title?: string;
  onSaved?: (id: string) => void;
};

export type AppContextValue = {
  options: PickerOptions;
  settings: SettingsLite;
  openEntity: (entity: EntityName, opts?: OpenEntityOptions) => void;
  openSearch: () => void;
  refresh: () => void;
};

export const AppContext = createContext<AppContextValue | null>(null);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}

export type ThemeContextValue = {
  theme: "dark" | "light";
  toggle: () => void;
};

export const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  toggle: () => {},
});

export function useTheme() {
  return useContext(ThemeContext);
}
