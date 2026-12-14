import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { origin, person } from "@/data/profile";
import { poster, projectPath, projects } from "@/data/projects";

type Props = { params: Promise<{ slug: string }> };

async function getProject({ params }: Props) {
  const { slug } = await params;
  return projects.find((p) => p.slug === slug) ?? notFound();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const p = await getProject(props);
  const title = p.name + " — Steven Frady";
  return {
    title,
    description: p.summary,
    alternates: { canonical: projectPath(p) },
    openGraph: {
      type: "article",
      siteName: person.name,
      title,
      description: p.summary,
      url: projectPath(p),
      images: [{ url: poster(p), alt: p.imageAlt ?? p.tagline }],
    },
    twitter: { card: "summary_large_image", title, description: p.summary, images: [poster(p)] },
  };
}

export default async function ProjectPage(props: Props) {
  const p = await getProject(props);
  const next = projects[(projects.indexOf(p) + 1) % projects.length];
  const structured = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: p.name + " — " + p.tagline,
    author: { "@id": person["@id"] },
    url: origin + projectPath(p),
    image: origin + poster(p),
    description: p.summary,
    keywords: p.stack,
    articleBody: p.notes.map(([, body]) => body).join("\n\n"),
  };

  return (
    <article className="frame case-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structured) }}
      />
      <Link href="/work" className="text-link back">
        <i className="icon-[lucide--arrow-left]" />
        All projects
      </Link>
      <div className="case-heading">
        <div className="micro">
          <span className="status" />
          {[p.category, p.year].filter(Boolean).join(" / ")}
        </div>
        <h1 className="page-heading">{p.name}</h1>
        <p>{p.summary}</p>
      </div>
      <div className="case-body">
        <div className="case-preview">
          <div className="case-media">
            {p.video ? (
              <video
                controls
                playsInline
                preload="metadata"
                style={{ aspectRatio: p.videoAspect }}
                poster={poster(p)}
                aria-label={p.name + " demo"}
                src={"/projects/" + p.video + ".webm"}
              />
            ) : (
              <Image
                src={poster(p)}
                width={1440}
                height={1120}
                sizes="(max-width: 850px) 94vw, 44vw"
                alt={p.imageAlt ?? p.name + " — " + p.tagline}
                preload
              />
            )}
          </div>
          <div className="inline-links">
            {p.url && (
              <a href={p.url} target="_blank" rel="noreferrer">
                Visit site <i className="icon-[lucide--arrow-up-right]" />
              </a>
            )}
            {p.source && (
              <a href={p.source}>
                View on GitHub <i className="icon-[ri--github-fill]" />
              </a>
            )}
            {p.video ? (
              <a href={"/projects/" + p.video + ".webm"} download>
                Download demo <i className="icon-[lucide--download]" />
              </a>
            ) : (
              <a href={poster(p)} target="_blank" rel="noreferrer">
                View full size <i className="icon-[lucide--expand]" />
              </a>
            )}
          </div>
        </div>
        <div className="case-notes">
          {p.notes.map(([heading, body]) => (
            <section key={heading}>
              <h2>{heading}</h2>
              <p>{body}</p>
            </section>
          ))}
          <div className="stack">
            <h3 className="micro">Built with</h3>
            <p>{p.stack.join(" · ")}</p>
          </div>
        </div>
      </div>
      <Link className="next-project" href={projectPath(next)}>
        <span>
          <span className="micro">Next project</span>
          {next.name}
        </span>
        <i className="icon-[lucide--arrow-right]" />
      </Link>
    </article>
  );
}
