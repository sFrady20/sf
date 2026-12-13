"use client";

import { useState } from "react";

export function CopyProfile() {
  const [state, setState] = useState<"ready" | "copying" | "copied" | "manual">("ready");

  async function copy() {
    setState("copying");
    try {
      const response = await fetch("/llms.txt");
      if (!response.ok) throw new Error("Profile unavailable");
      await navigator.clipboard.writeText(await response.text());
      setState("copied");
      setTimeout(() => setState("ready"), 2500);
    } catch {
      setState("manual");
    }
  }

  if (state === "manual") return <a href="/llms.txt">Open profile to copy ↗</a>;
  return (
    <button type="button" onClick={copy} disabled={state !== "ready"} aria-live="polite">
      <i className={state === "copied" ? "icon-[lucide--check]" : "icon-[lucide--copy]"} />
      {state === "copied"
        ? "Profile copied"
        : state === "copying"
          ? "Copying…"
          : "Copy profile for AI"}
    </button>
  );
}
