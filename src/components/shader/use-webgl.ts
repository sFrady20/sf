"use client";

import { useEffect, useState } from "react";

// Probe once per document, even when a whole gallery mounts together.
let supported: boolean | undefined;

export function supportsWebGL2() {
  if (supported !== undefined) return supported;
  const gl = document.createElement("canvas").getContext("webgl2");
  supported = gl !== null;
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return supported;
}

export function useWebGL2() {
  const [available, setAvailable] = useState<boolean>();
  useEffect(() => setAvailable(supportsWebGL2()), []);
  return available;
}
