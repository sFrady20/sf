"use client";

import { useEffect, useState } from "react";

const key = "sf-saved-tools";

function readSaved() {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (Array.isArray(value)) return value.filter((s): s is string => typeof s === "string");
  } catch {
    // The page still works when persistent storage is disabled.
  }
  return [];
}

export function useSavedTools() {
  const [saved, setSaved] = useState<string[]>([]);
  useEffect(() => {
    const sync = () => setSaved(readSaved());
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  function toggle(id: string) {
    const next = saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id];
    setSaved(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Keep the current tab usable even in private browsing.
    }
  }
  return { saved, toggle };
}

export function SaveTool({ name, active, toggle }: {
  name: string;
  active: boolean;
  toggle: () => void;
}) {
  return (
    <button
      type="button"
      className="tool-save"
      aria-label={"Save " + name}
      aria-pressed={active}
      title={active ? "Remove from saved tools" : "Save tool on this device"}
      onClick={toggle}
    >
      <i aria-hidden className={active ? "icon-[ri--bookmark-fill]" : "icon-[ri--bookmark-line]"} />
    </button>
  );
}
