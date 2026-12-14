"use client";

import { useState } from "react";
import { CopyToClipboard, CopyToClipboardIcon } from "@/components/copy-to-clipboard";

const functions = [
  ["mix", "Blend two values using a weight. A weight of 0.25 takes you a quarter of the way from the first to the second.", "mix(0.2, 0.8, 0.25)"],
  ["smoothstep", "Ease a value from zero to one between two edges. The first edge must be lower than the second.", "smoothstep(0.2, 0.8, 0.5)"],
  ["step", "Make a hard edge. Returns zero below the threshold and one at or above it.", "step(0.5, 0.75)"],
  ["clamp", "Keep a value within a minimum and maximum.", "clamp(1.2, 0.0, 1.0)"],
  ["fract", "Repeat a pattern by keeping the part after the floor of a value.", "fract(vec2(2.25, 3.75))"],
  ["mod", "Wrap a coordinate or time value over a period.", "mod(5.5, 2.0)"],
  ["floor", "Round down to the previous integer to get grid cell coordinates.", "floor(vec2(2.75, -1.25))"],
  ["abs", "Take the absolute value to mirror a coordinate around zero.", "abs(vec2(-0.4, 0.2))"],
  ["length", "Get the magnitude of a vector or the distance from the origin.", "length(vec2(3.0, 4.0))"],
  ["distance", "Measure the straight-line distance between two points.", "distance(vec2(0.2, 0.5), vec2(0.5))"],
  ["normalize", "Turn a nonzero vector into a unit direction.", "normalize(vec3(1.0, 2.0, 0.0))"],
  ["dot", "Measure alignment between unit vectors. Perpendicular directions give zero.", "dot(vec2(1.0, 0.0), vec2(0.0, 1.0))"],
  ["cross", "Find a vector perpendicular to two 3D directions.", "cross(vec3(1., 0., 0.), vec3(0., 1., 0.))"],
  ["reflect", "Bounce an incoming direction off a surface with a unit normal.", "reflect(vec2(0.5, -1.0), vec2(0., 1.))"],
  ["sin", "Generate a periodic wave using an angle in radians.", "sin(radians(90.0))"],
  ["atan", "Find the angle of a 2D direction in radians using y and x, in that order.", "atan(1.0, -1.0)"],
];

export function FunctionLibrary() {
  const [query, setQuery] = useState("");
  const matches = functions.filter(([name, description]) =>
    (name + " " + description).toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <input className="tool-entry" type="search" aria-label="Search functions" placeholder="Search by function or purpose"
        value={query} onChange={(e) => setQuery(e.target.value)} />
      {!matches.length && <p role="status">No functions found. Try “vector” or “edge”.</p>}
      <div className="function-grid">
        {matches.map(([name, description, expression]) => (
          <section key={name} className="tool-panel">
            <h2>{name}()</h2>
            <p>{description}</p>
            <div className="tool-suggestion">
              <code>{expression}</code>
              <CopyToClipboard content={expression} material="ghost" aria-label={"Copy " + name}>
                <CopyToClipboardIcon />
              </CopyToClipboard>
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
