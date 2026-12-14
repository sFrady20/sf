"use client";

import { type ComponentProps, useEffect, useRef, useState } from "react";
import { Button } from "earthling-ui/button";
import { cn } from "@/utils/cn";

export function CopyToClipboard({
  className,
  onClick,
  timeout = 2000,
  content,
  ...rest
}: ComponentProps<typeof Button> & { timeout?: number; content: string }) {
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const reset = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(reset.current), []);
  useEffect(() => {
    if (manual === null) return;
    dialog.current?.showModal();
    dialog.current?.querySelector("textarea")?.select();
  }, [manual]);

  return (
    <>
      <Button
        {...rest}
        className={cn("group gap-2", className)}
        data-copied={copied}
        onClick={async (e) => {
          onClick?.(e);
          if (e.defaultPrevented) return;
          try {
            await navigator.clipboard.writeText(content);
            setCopied(true);
            clearTimeout(reset.current);
            reset.current = setTimeout(() => setCopied(false), timeout);
          } catch {
            setManual(content);
          }
        }}
      />
      {copied && <span className="sr-only" role="status">Copied</span>}
      {manual !== null && (
        <dialog ref={dialog} className="manual-copy" aria-label="Copy manually" onClose={() => setManual(null)}>
          <p>Use your device’s Copy command</p>
          <textarea readOnly value={manual} aria-label="Text to copy" />
          <button type="button" className="pill" onClick={() => dialog.current?.close()}>Done</button>
        </dialog>
      )}
    </>
  );
}

export function CopyToClipboardIcon({ className, ...rest }: ComponentProps<"i">) {
  return (
    <i
      {...rest}
      className={cn(
        "icon-[ri--file-copy-2-line] group-data-[copied=true]:icon-[ri--file-check-line] group-data-[copied=true]:text-green-500",
        className,
      )}
    />
  );
}
