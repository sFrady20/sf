import type { ReactNode } from "react";
import Link from "next/link";
import { TooltipProvider } from "earthling-ui/tooltip";
import { CastSenderProvider } from "@/components/cast/sender";
import { CommandPalette } from "@/components/command-palette";
import { ThemeEffect } from "@/components/theme-effect";
import { CopyProfile } from "@/components/copy-profile";
import { SiteHeader } from "@/components/site-header";
import { email, moreLinks, navigation, resume, socials } from "@/data/profile";
import { projectPath, projects } from "@/data/projects";
import "./portfolio.css";

const commands = [
  { href: "/#top", label: "Home" },
  ...navigation,
  ...moreLinks,
  ...projects.map((project) => ({
    label: project.name,
    href: projectPath(project),
    keywords: [project.category, project.tagline, ...project.stack].join(" "),
  })),
];

function Footer() {
  return (
    <footer className="site-footer">
      <div className="frame">
        <div className="footer-main">
          <div>
            <p className="micro">Get in touch</p>
            <a className="footer-email" href={"mailto:" + email}>
              {email} <i className="icon-[lucide--arrow-up-right]" />
            </a>
            <div className="inline-links">
              <a href={resume} target="_blank" rel="noreferrer">
                Résumé ↗
              </a>
              <CopyProfile />
              <a href="https://venmo.com/?txn=pay&recipients=sfrady">Buy me a coffee ↗</a>
            </div>
          </div>
          <nav aria-label="More on this site">
            {[...navigation, ...moreLinks].map(({ href, label }) => (
              <Link key={href} href={href}>
                {label}
              </Link>
            ))}
          </nav>
          <nav aria-label="Elsewhere">
            {socials.map(({ href, label }) => (
              <a key={href} href={href} rel="me">
                {label}
              </a>
            ))}
          </nav>
        </div>
        <div className="footer-bottom micro">
          <span>© {new Date().getFullYear()} Steven Frady</span>
          <a href="/llms.txt">Text version</a>
          <a href="/portfolio.json">JSON</a>
          <a href="#top">Back to top ↑</a>
        </div>
      </div>
    </footer>
  );
}

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <CastSenderProvider>
      <TooltipProvider delayDuration={300}>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <SiteHeader />
        <CommandPalette links={commands} />
        <ThemeEffect>
          <div id="top" />
          <main id="main" tabIndex={-1}>
            {children}
          </main>
          <Footer />
        </ThemeEffect>
      </TooltipProvider>
    </CastSenderProvider>
  );
}
