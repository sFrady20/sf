"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { toolCategories } from "@/data/tools";
import { directory, type Entry } from "./catalog";
import { SaveTool, useSavedTools } from "./saved";
import { ToolArt } from "./art";

const groups = [
  { id: "all", label: "All tools" },
  ...toolCategories,
  { id: "saved", label: "Saved" },
];

function normalize(text: string) {
  return text.toLowerCase().replace(/→|\bto\b|[^a-z0-9]+/g, " ").trim().split(/\s+/).filter(Boolean);
}

function match(tool: Entry, words: string[]) {
  const variants = words.length ? tool.variants?.filter((variant) => {
    const entry = normalize(variant.label + " " + variant.href.split("/").pop()).join(" ");
    return words.every((word) => entry.includes(word));
  }) ?? [] : [];
  if (variants.length || words.every((word) => tool.terms.includes(word))) {
    // A specific conversion should open directly, even if its parent has dozens of presets.
    const exact = variants.find((v) => normalize(v.label).join(" ") === words.join(" "));
    const target = exact ?? (variants.length === 1 ? variants[0] : undefined);
    return [{ tool, target, variants }];
  }
  return [];
}

export function ToolsIndex() {
  const params = useSearchParams();
  const router = useRouter();
  const search = useRef<HTMLInputElement>(null);
  const { saved, toggle } = useSavedTools();
  const query = params.get("q") ?? "";
  const category = groups.find((g) => g.id === params.get("category"))?.id ?? "all";
  const list = params.get("view") === "list";
  const words = normalize(query);
  const results = directory
    .filter((tool) => category === "all" || (category === "saved" ? saved.includes(tool.id) : tool.group === category))
    .flatMap((tool) => match(tool, words))
    .sort((a, b) => Number(!!b.target) - Number(!!a.target));

  function update(values: Record<string, string>) {
    const url = new URL(window.location.href);
    for (const [field, value] of Object.entries(values)) {
      if (value) url.searchParams.set(field, value);
      else url.searchParams.delete(field);
    }
    window.history.replaceState(null, "", url);
  }

  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.altKey || event.metaKey || event.defaultPrevented) return;
      if (event.target instanceof HTMLElement && event.target.closest("input,textarea,select,[contenteditable],[role=dialog]")) return;
      event.preventDefault();
      search.current?.focus();
    };
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  return (
    <div className="tool-directory">
      <div className="tool-mast">
        <h1 className="page-heading">Tools<span className="spark" aria-hidden /></h1>
        <form
          role="search"
          className="search"
          onSubmit={(event) => {
            event.preventDefault();
            const first = results[0];
            if (first && words.length) router.push(first.target?.href ?? first.tool.href);
          }}
        >
          <i className="icon-[lucide--search]" />
          <input
            type="search"
            aria-label="Search tools"
            placeholder={"Search " + directory.length + " tools"}
            ref={search}
            value={query}
            onChange={(e) => update({ q: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === "Escape" && !query) e.currentTarget.blur();
            }}
          />
          {query ? (
            <button type="button" aria-label="Clear search" onClick={() => {
              update({ q: "" });
              search.current?.focus();
            }}><i className="icon-[lucide--x]" /></button>
          ) : <kbd>/</kbd>}
        </form>
      </div>
      <div className="tool-toolbar">
        <label className="tool-switch tool-category-select">
          <i className="icon-[lucide--list-filter]" />
          {groups.find((group) => group.id === category && group.id !== "saved")?.label ?? "Category"}
          <i className="icon-[lucide--chevron-down]" />
          <select aria-label="Filter tools" value={category} onChange={(event) =>
            update({ category: event.target.value === "all" ? "" : event.target.value })
          }>
            {category === "saved" && <option value="saved" disabled>Category</option>}
            {groups.filter((group) => group.id !== "saved").map((group) =>
              <option key={group.id} value={group.id}>{group.label}</option>
            )}
          </select>
        </label>
        <div className="tool-tabs" role="group" aria-label="Filter tools">
          {groups.map((group) => (
            <button
              type="button"
              data-group={group.id}
              key={group.id}
              aria-pressed={group.id === category}
              onClick={() => update({ category: group.id === "all" || category === group.id ? "" : group.id })}
            >
              {group.id === "saved" && <i className="icon-[ri--bookmark-line]" />}
              {group.label}
              {group.id === "saved" && saved.length > 0 && <span>{saved.length}</span>}
            </button>
          ))}
        </div>
        <div className="tool-views" role="group" aria-label="Display tools">
          <button aria-label="Grid view" aria-pressed={!list} onClick={() => update({view: ""})}>
            <i className="icon-[lucide--layout-grid]" />
          </button>
          <button aria-label="List view" aria-pressed={list} onClick={() => update({view: "list"})}>
            <i className="icon-[lucide--list]" />
          </button>
        </div>
      </div>
      <p role="status" className="sr-only">{results.length} tools found</p>
      {results.length === 0 && (
        <div className="tools-empty">
          {category === "saved" && !saved.length ? (
            <>
              <h2>No saved tools yet</h2>
              <p>Use the bookmark on any tool to save it on this device.</p>
            </>
          ) : <h2>No tools matched your filters</h2>}
          <button className="pill" onClick={() => update({ category: "", q: "" })}>Show all tools</button>
        </div>
      )}
      <ul className={list ? "tool-list" : "tool-grid"}>
        {results.map(({ tool, target, variants }) => (
          <li className="tool-card" key={tool.id}>
            <Link href={target?.href ?? tool.href} prefetch={false} className="tool-open">
              {list ? <i className={"tool-symbol " + tool.icon} /> : <ToolArt id={tool.id} />}
              <div className="tool-caption">
                <h2>{target?.label ?? tool.name}</h2>
                <p>{tool.summary}</p>
              </div>
              <i className="tool-arrow icon-[lucide--arrow-up-right]" />
            </Link>
            <SaveTool active={saved.includes(tool.id)} name={tool.name} toggle={() => toggle(tool.id)} />
            {variants.length > 1 && !target && (
              <div className="tool-matches">
                {variants.map((v) => <Link key={v.href} href={v.href} prefetch={false}>{v.label}</Link>)}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
