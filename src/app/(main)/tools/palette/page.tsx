import Intro from "./intro.mdx";
import {
  PaletteEditor,
  PaletteExamples,
  PaletteExport,
  PaletteProvider,
  SavedPalettes,
} from "./components";
import { Metadata } from "next";
import { ToolShell } from "../shell";
import { ToolHeader, ToolProse } from "../ui";

export const metadata: Metadata = {
  title: "Procedural Palette Generation Tool - Steven Frady",
  description:
    "Create customizable color palettes for GLSL shaders using a simple cosine-based formula",
  openGraph: {
    title: "Procedural Palette Generation Tool - Steven Frady",
    images: [
      {
        alt: "Procedural Palette Generation Tool - Steven Frady",
        type: "image/png",
        width: 1200,
        height: 675,
        url: `https://stevenfrady.com/palette-tool.png`,
      },
    ],
  },
};

export default async function () {
  return (
    <ToolShell>
      <div className="flex flex-col gap-8">
        <ToolHeader title="Shader palette" description="Tune a cosine gradient, preview it in motion and copy the GLSL." />
        <PaletteProvider>
          <PaletteEditor />
          <PaletteExamples />
          <PaletteExport />
          <SavedPalettes />
        </PaletteProvider>
      </div>
      <ToolProse><Intro /></ToolProse>
    </ToolShell>
  );
}
