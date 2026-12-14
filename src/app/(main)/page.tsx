import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Artwork, FairfaxTime } from "@/components/artwork";
import { education, experienceList } from "@/data/experience";
import { featured, projects, projectPath, poster, type Project } from "@/data/projects";
import { intro, person, practice, resume, role } from "@/data/profile";
import { shaderData } from "@/data/shaders";
import { yearsOfExperience } from "@/vars";

export const metadata: Metadata = {
  openGraph: {
    title: person.name + " — " + role,
    description: intro,
    type: "website",
    url: "/",
    siteName: person.name,
    images: [
      { url: "/opengraph-image.png", width: 1200, height: 630, alt: person.name + " — " + role },
    ],
  },
  twitter: { card: "summary_large_image", images: ["/opengraph-image.png"] },
  alternates: {
    canonical: "/",
    types: { "text/plain": "/llms.txt", "application/json": "/portfolio.json" },
  },
};

const coverArt: Record<string, string> = {
  linq: "/projects/linq-stage.jpg",
  wanderseat: "/projects/wanderseat-banff.jpg",
};

function Cover({ project }: { project: Project }) {
  const { slug } = project;
  const branded = slug === "linq" || slug === "dealerrev";
  return (
    <div className={"cover " + slug}>
      <Image
        className="cover-art"
        src={coverArt[slug] ?? poster(project)}
        alt=""
        fill
        loading="eager"
        sizes="(max-width: 760px) 94vw, 31vw"
      />
      {slug === "wanderseat" && (
        <span className="wanderseat-logo" aria-hidden="true">
          <Image src="/projects/wanderseat-mark.svg" alt="" width={48} height={45} />
          {project.name}
        </span>
      )}
      {branded && (
        <Image
          className="cover-logo"
          alt=""
          width={480}
          height={100}
          src={slug === "linq" ? "/projects/linq-logo.png" : "/projects/dealerrev-logo.svg"}
        />
      )}
    </div>
  );
}

function SelectedWork() {
  return (
    <section className="frame selected" id="work" aria-labelledby="work-heading">
      <div className="section-head">
        <h2 id="work-heading">
          <span className="spark" aria-hidden="true" />
          Selected work
        </h2>
        <Link href="/work" className="text-link">
          All projects <span className="count">({projects.length})</span>
          <i className="icon-[lucide--arrow-up-right]" />
        </Link>
      </div>
      <div className="triptych">
        {featured.map((project) => (
          <Link key={project.slug} href={projectPath(project)} className="feature">
            <Cover project={project} />
            <h3>
              {project.name} <i className="icon-[lucide--arrow-up-right]" />
            </h3>
            <p>{project.tagline}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

function About() {
  return (
    <section className="frame bio" id="about" aria-labelledby="about-heading">
      <div className="about-copy">
        <Image src="/portrait.png" width={90} height={90} alt="Steven Frady" />
        <h2 id="about-heading">About me</h2>
        <p>
          I started out making games. These days I build interfaces for satellite hardware at Rugged
          Logic, write shaders and DJ as <a href="https://www.slowjam.dj/">SlowJam</a>. Playing
          shows led me to build <Link href="/work/linq">LINQ</Link> for the people I share the booth
          with.
        </p>
        <p>{practice}</p>
        <a className="text-link" href={resume}>
          View résumé <i className="icon-[lucide--arrow-up-right]" />
        </a>
      </div>
      <div id="experience">
        <h3 className="micro">Experience</h3>
        {experienceList.map((item, i) => (
          <details key={item.place} open={i === 0}>
            <summary>
              <span>
                <b>{item.place}</b>
                <small>{item.position}</small>
              </span>
              <span className="years">{item.years}</span>
              <i className="icon-[lucide--plus]" />
            </summary>
            <p>{item.work}</p>
          </details>
        ))}
        <p className="education">
          {education.degree}
          <br />
          {education.school} · {education.years}
        </p>
      </div>
    </section>
  );
}

function Gallery() {
  return (
    <section className="frame gallery" id="shaders">
      <div className="section-head">
        <h2>
          <span className="spark" aria-hidden="true" />
          Shaders
        </h2>
        <Link href="/shaders" className="text-link">
          All shaders <i className="icon-[lucide--arrow-up-right]" />
        </Link>
      </div>
      <div className="triptych">
        {["genuary/2022/18", "genuary/2025/13", "genuary/2024/13"].map((path) => (
          <Link href={"/shaders/" + path} className="feature" key={path}>
            <div className="cover">
              <Image
                alt=""
                src={"/shaders/" + path + ".png"}
                fill
                className="cover-art"
                sizes="(max-width: 760px) 94vw, 31vw"
              />
            </div>
            <h3>
              {shaderData[path].title} <i className="icon-[lucide--arrow-up-right]" />
            </h3>
            <p>{shaderData[path].subtitle}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <section className="intro" aria-labelledby="name">
        <div className="frame intro-inner">
          <div className="intro-copy">
            <div className="location micro">
              <span className="status" /> Fairfax, VA <span className="divider">/</span>{" "}
              <FairfaxTime />
            </div>
            <h1 id="name">Steven Frady</h1>
            <p className="role">{role}</p>
            <p className="intro-text">
              I’ve spent {yearsOfExperience()}+ years building interfaces for games, live events and
              satellite hardware. Today I design and ship products for musicians, travelers and
              businesses while exploring creative coding.
            </p>
            <div className="actions">
              <a href="#work" className="pill solid">
                View work <i className="icon-[lucide--arrow-down]" />
              </a>
              <a href={resume} className="pill" target="_blank" rel="noreferrer">
                Résumé <i className="icon-[lucide--arrow-up-right]" />
              </a>
            </div>
          </div>
          <Artwork />
        </div>
      </section>
      {/* Keep incoming links to the previous homepage’s work sections useful. */}
      <span id="apps" />
      <span id="oss" />
      <span id="freelance" />
      <SelectedWork />
      <About />
      <Gallery />
    </>
  );
}
