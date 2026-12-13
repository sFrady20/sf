"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

type Entry = {
  name: string;
  href: string;
  category: string;
  tagline: string;
  image: string;
  keywords: string;
};

export function ProjectIndex({ entries }: { entries: Entry[] }) {
  const params = useSearchParams();
  const categories = ["All", ...new Set(entries.map((p) => p.category))];
  const category = categories.find((c) => c === params.get("category")) ?? "All";
  const query = params.get("q") ?? "";
  const terms = query.toLowerCase().trim().split(/\s+/);
  const matches = entries.filter((p) => {
    if (category !== "All" && p.category !== category) return false;
    const text = [p.name, p.tagline, p.keywords, p.category].join(" ").toLowerCase();
    return terms.every((word) => text.includes(word));
  });

  // A link can be shared with its filters, and Back restores the same list.
  function filter(group: string, text: string) {
    const url = new URL(window.location.href);
    if (group === "All") url.searchParams.delete("category");
    else url.searchParams.set("category", group);
    if (!text) url.searchParams.delete("q");
    else url.searchParams.set("q", text);
    window.history.replaceState(null, "", url);
  }

  return (
    <>
      <div className="filter-row">
        <div className="categories" role="group" aria-label="Filter by category">
          {categories.map((c) => (
            <button key={c} aria-pressed={category === c} onClick={() => filter(c, query)}>
              {c}
            </button>
          ))}
        </div>
        <label className="search">
          <i className="icon-[lucide--search]" />
          <input
            value={query}
            onChange={(e) => filter(category, e.currentTarget.value)}
            type="search"
            aria-label="Search projects"
            placeholder="Search projects or tech"
          />
        </label>
      </div>
      <p role="status" className="micro result-count">
        {matches.length} {matches.length === 1 ? "project" : "projects"}
      </p>
      {matches.length === 0 && (
        <div className="no-results">
          <p>No projects match these filters.</p>
          <button className="pill" onClick={() => filter("All", "")}>
            Clear filters
          </button>
        </div>
      )}
      <ul className="project-list">
        {matches.map(({ href, name, image, tagline, category }) => (
          <li key={href}>
            <Link href={href} prefetch={false}>
              <Image alt="" src={image} width={168} height={108} />
              <span className="project-name">{name}</span>
              <span className="tagline">{tagline}</span>
              <span className="micro">{category}</span>
              <i className="icon-[lucide--arrow-up-right]" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
