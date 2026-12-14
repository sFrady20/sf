import { notFound } from "next/navigation";
import Link from "next/link";
import highlight from "highlight.js/lib/core";
import glsl from "highlight.js/lib/languages/glsl";
import { CodePanel, ShaderStage } from "./components";
import { shaderData } from "@/data/shaders";
import { isShaderPath } from "@/lib/shader-source";
import type { Metadata } from "next";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import "./shader-page.css";

highlight.registerLanguage("glsl", glsl);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ ["shader-path"]: string[] }>;
}): Promise<Metadata | undefined> {
  const { "shader-path": shaderPath } = await params;
  const data = shaderData[shaderPath.join("/")];
  if (!data) return undefined;

  const title = `${data.title}${
    data.subtitle ? ` - ${data.subtitle}` : ``
  } - A GLSL shader by Steven Frady`;

  return {
    title,
    openGraph: {
      title,
      url: `/shaders/${shaderPath.join("/")}`,
      images: [
        {
          alt: title,
          type: "image/png",
          width: 1200,
          height: 630,
          url: `https://stevenfrady.com/opengraph/shaders/${shaderPath.join(
            "/",
          )}`,
        },
      ],
    },
    twitter: {
      title,
      card: "summary_large_image",
      site: "Steven Frady",
      images: [
        {
          alt: title,
          type: "image/png",
          width: 1200,
          height: 630,
          url: `https://stevenfrady.com/opengraph/shaders/${shaderPath.join(
            "/",
          )}`,
        },
      ],
    },
  };
}

export default async function ShaderPage({
  params,
}: {
  params: Promise<{ "shader-path": string[] }>;
}) {
  const path = (await params)["shader-path"].join("/");
  if (!isShaderPath(path)) notFound();

  const file = `${path}.frag.glsl`;
  const source = await readFile(join(process.cwd(), "src/shaders", file), "utf8")
    .catch((error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT" || error.code === "ENOTDIR") notFound();
      throw error;
    });
  // The player needs GLSLify's output. Display and copy the original file.
  const frag = (await import(`@/shaders/${path}.frag.glsl`)).default;
  const shader = shaderData[path];
  const html = highlight.highlight(source, { language: "glsl" }).value;

  return (
    <article id="shader">
      <ShaderStage
        key={path}
        path={path}
        title={shader?.title ?? file}
        subtitle={shader?.subtitle ?? "GLSL"}
        poster={shader && `/shaders/${path}.png`}
        frag={frag}
      />
      <section id="source" className="shader-source" aria-labelledby="source-title">
        <div className="frame">
          <div className="section-head">
            <h2 id="source-title"><span className="spark" aria-hidden="true" />Source code</h2>
            <Link className="text-link" href="/shaders">
              More shaders <i className="icon-[lucide--arrow-up-right]" />
            </Link>
          </div>
          <CodePanel key={path} path={path} source={source}>
            <code dangerouslySetInnerHTML={{ __html: html }} />
          </CodePanel>
          <a className="text-link shader-return" href="#shader">
            Back to shader <i className="icon-[lucide--arrow-up]" />
          </a>
        </div>
      </section>
    </article>
  );
}
