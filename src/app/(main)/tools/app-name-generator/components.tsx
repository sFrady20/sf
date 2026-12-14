"use client";

import { useState } from "react";
import { CopyToClipboard, CopyToClipboardIcon } from "@/components/copy-to-clipboard";
import { Field, Panel, PanelHeader, Select } from "../ui";

const styles = {
  Simple: ["base", "pad", "box", "kit", "lab", "line", "stack", "space", "desk", "board", "room", "works"],
  Outdoors: ["fern", "ridge", "pine", "wave", "field", "vale", "stone", "peak", "tide", "brook", "bay", "lake"],
  Playful: ["pop", "bee", "bug", "cat", "hop", "bop", "spark", "loop", "jam", "puff", "club", "buddy"],
};

export function AppNames() {
  const [seed, setSeed] = useState("");
  const [style, setStyle] = useState<keyof typeof styles>("Simple");
  const [offset, setOffset] = useState(0);
  const words = seed.match(/[\p{L}\p{N}]+/gu) ?? ["Orbit"];
  const options = styles[style];
  const names = Array.from({ length: 6 }, (_, index) => {
    const word = words[(offset + index) % words.length];
    return word[0].toUpperCase() + word.slice(1).toLowerCase() + options[(offset + index) % options.length];
  });
  return (
    <>
      <div className="flex flex-wrap items-center gap-4">
        <input className="tool-entry grow" type="text" aria-label="Keywords" placeholder="Try Orbit, Signal or Pixel" maxLength={64}
          value={seed} onChange={(e) => setSeed(e.target.value)} />
        <Field label="Style">
          <Select value={style} onChange={(e) => setStyle(e.target.value as keyof typeof styles)}>
            {Object.keys(styles).map((name) => <option key={name}>{name}</option>)}
          </Select>
        </Field>
        <button className="pill solid" onClick={() => setOffset(offset + 5)}>More names <i className="icon-[lucide--shuffle]" /></button>
      </div>
      <Panel>
        <PanelHeader label="Suggestions" meta="Availability unchecked" />
        {names.map((name) => (
          <div key={name} className="tool-suggestion">
            <span>{name}</span>
            <CopyToClipboard content={name} aria-label={"Copy " + name} material="ghost">
              <CopyToClipboardIcon />
            </CopyToClipboard>
          </div>
        ))}
      </Panel>
    </>
  );
}
