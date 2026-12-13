import type { Metadata } from "next";
import { ProjectIndex } from "./project-index";
import { projects, poster, projectPath } from "@/data/projects";
import { origin } from "@/data/profile";

export const metadata: Metadata = {
  title: "Work — Steven Frady",
  description:
    "Browse Steven Frady’s software, AI experiments, games, developer tools and interactive installations.",
  alternates: { canonical: "/work" },
};

export default function Work() {
  const list = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Steven Frady’s projects",
    itemListElement: projects.map((p, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: origin + projectPath(p),
      name: p.name,
    })),
  };

  return (
    <div className="frame work-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(list) }}
      />
      <h1 className="page-heading">All projects</h1>
      <ProjectIndex
        entries={projects.map((p) => ({
          href: projectPath(p),
          name: p.name,
          category: p.category,
          tagline: p.tagline,
          image: poster(p),
          keywords: [p.summary, ...p.stack].join(" "),
        }))}
      />
    </div>
  );
}
