"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
export function MenuController() {
  const path = usePathname();
  useEffect(() => {
    document
      .querySelectorAll<HTMLDetailsElement>('details[name="portal-menu"][open]')
      .forEach((d) => {
        d.open = false;
      });
  }, [path]);
  useEffect(() => {
    const menus = () =>
      Array.from(
        document.querySelectorAll<HTMLDetailsElement>(
          'details[name="portal-menu"]',
        ),
      );
    const click = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      for (const d of menus())
        if (!d.contains(target) || target.closest("a,button")) d.open = false;
    };
    const toggle = (event: Event) => {
      const d = event.target;
      if (d instanceof HTMLDetailsElement && d.name === "portal-menu" && d.open)
        for (const other of menus()) if (other !== d) other.open = false;
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        const d = menus().find((d) => d.open);
        if (d) {
          d.open = false;
          d.querySelector("summary")?.focus();
          event.preventDefault();
        }
      }
    };
    document.addEventListener("click", click);
    document.addEventListener("toggle", toggle, true);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("click", click);
      document.removeEventListener("toggle", toggle, true);
      document.removeEventListener("keydown", key);
    };
  }, []);
  return null;
}
