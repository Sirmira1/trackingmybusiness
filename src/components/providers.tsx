"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { PickerOptions } from "@/lib/queries";
import type { EntityName } from "@/lib/entities";
import { ENTITIES } from "@/lib/entities";
import { configureFormatting } from "@/lib/format";
import { setTheme as persistTheme } from "@/lib/actions";
import {
  AppContext,
  ThemeContext,
  type OpenEntityOptions,
  type SettingsLite,
} from "./context";
import { EntityForm } from "./entity-form";
import { Modal } from "./modal";
import { SearchPalette } from "./search-palette";

type StackItem = OpenEntityOptions & { entity: EntityName; key: number };

export function Providers({
  options,
  settings,
  children,
}: {
  options: PickerOptions;
  settings: SettingsLite;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [stack, setStack] = useState<StackItem[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [theme, setThemeState] = useState<"dark" | "light">(
    settings.theme === "light" ? "light" : "dark",
  );

  // Money and dates follow the business settings everywhere on the client.
  configureFormatting(settings.currency, settings.locale);

  useEffect(() => {
    const stored = window.localStorage.getItem("devbiz-theme");
    if (stored === "light" || stored === "dark") {
      setThemeState(stored);
      document.documentElement.dataset.theme = stored;
    } else {
      document.documentElement.dataset.theme = theme;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((current) => {
      const next = current === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      window.localStorage.setItem("devbiz-theme", next);
      void persistTheme(next);
      return next;
    });
  }, []);

  const openEntity = useCallback((entity: EntityName, opts: OpenEntityOptions = {}) => {
    setStack((s) => [...s, { ...opts, entity, key: Date.now() + s.length }]);
  }, []);

  const closeTop = useCallback(() => setStack((s) => s.slice(0, -1)), []);

  const value = useMemo(
    () => ({
      options,
      settings,
      openEntity,
      openSearch: () => setSearchOpen(true),
      refresh: () => router.refresh(),
    }),
    [options, settings, openEntity, router],
  );

  // Global keyboard shortcuts — the app should never need the mouse.
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;

      const shortcuts: Record<string, EntityName> = {
        c: "client",
        p: "project",
        t: "task",
        e: "expense",
        i: "invoice",
        l: "lead",
      };
      if (e.key === "/") {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.shiftKey && shortcuts[e.key.toLowerCase()]) {
        e.preventDefault();
        openEntity(shortcuts[e.key.toLowerCase()]);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [openEntity]);

  return (
    <ThemeContext.Provider value={{ theme, toggle: toggleTheme }}>
      <AppContext.Provider value={value}>
        {children}

        {stack.map((item, index) => (
          <Modal
            key={item.key}
            open={index === stack.length - 1}
            onClose={closeTop}
            size="md"
            title={
              item.title ??
              `${item.record ? "Edit" : "New"} ${ENTITIES[item.entity].label.toLowerCase()}`
            }
          >
            <EntityForm
              entity={item.entity}
              record={item.record}
              defaults={item.defaults}
              onCancel={closeTop}
              onDone={(id) => {
                closeTop();
                item.onSaved?.(id);
                router.refresh();
              }}
            />
          </Modal>
        ))}

        <SearchPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
      </AppContext.Provider>
    </ThemeContext.Provider>
  );
}
