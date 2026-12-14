import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Colophon - Steven Frady",
  description:
    "How this site is built — the framework, the type, and the systems behind it.",
};

//label/value rows, same rhythm as the experience list on home
function Row(props: { label: string; children: React.ReactNode }) {
  const { label, children } = props;
  return (
    <div className="flex flex-col sm:flex-row gap-1 sm:gap-5 items-baseline py-4 border-b border-foreground/10 last:border-b-0">
      <div className="w-[140px] shrink-0 font-title text-sm opacity-70">
        {label}
      </div>
      <div className="text-sm leading-relaxed opacity-90">{children}</div>
    </div>
  );
}

export default function ColophonPage() {
  return (
    <div className="container py-[120px] md:pt-[180px]">
      <div className="mx-auto max-w-[680px] flex flex-col gap-10">
        <div className="flex flex-col gap-4">
          <div className="font-title text-xs uppercase tracking-widest opacity-50">
            how this site is built
          </div>
          <h1 className="text-2xl md:text-3xl font-title">Colophon</h1>
          <p className="text-sm md:text-md leading-relaxed opacity-80 text-balance">
            A look at what powers my portfolio, from the hand-written shaders
            to the tools I use to build the site with AI.
          </p>
        </div>

        <div className="flex flex-col">
          <Row label="Framework">
            Next.js (App Router), React, and TypeScript
          </Row>
          <Row label="Styling">Tailwind CSS v4, configured entirely in CSS</Row>
          <Row label="Components">
            <Link
              href="https://github.com/earthling-collective/earthling-ui"
              target="_blank"
              className="underline"
            >
              earthling-ui
            </Link>
            , my own component library, used throughout the site
          </Row>
          <Row label="Motion">
            CSS transitions and Motion. The homepage shader plays automatically unless you prefer reduced motion.
          </Row>
          <Row label="Shaders">
            three.js and react-three-fiber, with GLSL composed through glslify
          </Row>
          <Row label="Type">
            Geist Sans and Geist Mono, alongside Optiker-K and Zighead
          </Row>
          <Row label="Audio">An HTML audio player for my theme song</Row>
          <Row label="Content">
            Project notes in TypeScript, also available as{" "}
            <a href="/llms.txt" className="underline">plain text</a> and{" "}
            <a href="/portfolio.json" className="underline">JSON</a>
          </Row>
          <Row label="Package manager">bun</Row>
          <Row label="Theming">
            a cookie-based theme system with named themes, a custom theme
            editor, and a System setting that follows the device and activates
            holiday themes on their dates
          </Row>
          <Row label="Theme effects">
            <Link
              href="https://canvasui.dev"
              target="_blank"
              className="underline"
            >
              canvas-ui
            </Link>
            , which renders live HTML inside a canvas so every theme can carry
            its own WebGL effect — a force field, drifting clouds, rain on
            glass. Browsers without the API get the plain page
          </Row>
          <Row label="Casting">
            shader pages can be cast to a TV through a custom Chromecast
            receiver
          </Row>
        </div>
      </div>
    </div>
  );
}
