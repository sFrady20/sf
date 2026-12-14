export function shaderSourceUrl(path: string) {
  const file = path.split("/").map(encodeURIComponent).join("/");
  return `https://github.com/sFrady20/sf/blob/main/src/shaders/${file}.frag.glsl`;
}

export function isShaderPath(path: string) {
  return /^[\w-]+(?:\/[\w-]+)*$/.test(path);
}
