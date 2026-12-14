"use client";

import { usePathname } from "next/navigation";
import { type ComponentProps, type ReactNode, useEffect, useState } from "react";
import { cn } from "@/utils/cn";
import { currentTool } from "./catalog";
import { ToolArt } from "./art";

export function ToolHeader({ title, description }: { title: ReactNode; description: ReactNode }) {
  const tool = currentTool(usePathname());
  return (
    <header className="tool-heading">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {tool && <ToolArt id={tool.id} />}
    </header>
  );
}

export function Panel({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("tool-panel", className)} />;
}

export function PanelHeader({ label, meta, children, className }: {
  label: ReactNode;
  meta?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("tool-panel-header", className)}>
      <strong>{label}</strong>
      {meta !== undefined && <span className="tool-panel-meta">{meta}</span>}
      <div className="flex-1" />
      {children}
    </div>
  );
}

export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <span className={cn("tool-select", className)}>
      <select {...props}>{children}</select>
      <i aria-hidden className="icon-[lucide--chevron-down]" />
    </span>
  );
}

export function NumberInput({ className, ...props }: ComponentProps<"input">) {
  return <input {...props} type="number" className={cn("tool-number w-[100px] font-mono", className)} />;
}

export function Field({ label, children }: { label: ReactNode; children: ReactNode }) {
  return <label className="tool-field"><span>{label}</span>{children}</label>;
}

export function ToolProse({ children, className }: { children: ReactNode; className?: string }) {
  return <article className={cn("tool-prose", className)}>{children}</article>;
}

export const prettySize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${(bytes / 1024).toFixed(1)} KB`
    : `${(bytes / 1024 / 1024).toFixed(2)} MB`;

type DropProps = {
  file: File | null;
  onFile: (file: File | null) => void;
  hint?: string;
  meta?: ReactNode;
  className?: string;
};

export function FileDrop({ file, onFile, accept, icon, hint, meta, className }: DropProps & {
  accept: string;
  icon: string;
  hint: string;
}) {
  const [thumb, setThumb] = useState("");
  useEffect(() => {
    if (!file?.type.startsWith("image/")) return setThumb("");
    const url = URL.createObjectURL(file);
    setThumb(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <div className={cn("tool-drop", className)} data-loaded={!!file}>
      <input
        type="file"
        accept={accept}
        aria-label={hint}
        onChange={(e) => {
          const next = e.currentTarget.files?.[0];
          if (next) onFile(next);
          e.currentTarget.value = "";
        }}
      />
      {thumb ? <img src={thumb} alt="" /> : <i aria-hidden className={icon} />}
      <div className="min-w-0">
        <b className={file ? "block truncate" : undefined}>{file ? file.name : hint}</b>
        <small>{file ? meta ?? prettySize(file.size) : "Browse files or drag and drop"}</small>
      </div>
      {file && <small className="ml-auto max-md:hidden">Replace file</small>}
    </div>
  );
}

export function ImageDrop({ hint = "Choose an image", ...props }: DropProps) {
  return <FileDrop {...props} hint={hint} accept="image/*" icon="icon-[lucide--image-plus]" />;
}
