import { toolCategories, type Tool } from "@/data/tools";

// Short labels for the directory. Individual tool pages have room for the full explanation.
const labels: Record<string, [string, string]> = {
  convert: ["Image converter", "Switch between PNG, JPG, WebP and AVIF."],
  "json-format": ["Encode, decode & format", "Clean up JSON or work with Base64, URLs and HTML."],
  color: ["Color converter", "Translate HEX, RGB, HSL and OKLCH colors."],
  uppercase: ["Case converter", "Turn text into camelCase, slugs and more."],
  audio: ["Audio converter", "Change audio formats or extract sound from video."],
  password: ["Password generator", "Set the length and choose which characters to use."],
  resize: ["Image resizer", "Resize an image by dimensions or scale."],
  diff: ["Text diff", "Compare two versions of a text line by line."],
  palette: ["Shader palette", "Design a gradient and export its GLSL formula."],
  "trim-whitespace": ["Whitespace & lines", "Trim spaces, sort lines and remove duplicates."],
  cron: ["Cron explainer", "Read a schedule and check the next run times."],
  base: ["Number base converter", "Convert binary, octal, decimal and hexadecimal."],
  sha256: ["Hash generator", "Compute a digest from text in your browser."],
  timestamp: ["Unix timestamp", "Convert between epoch time and calendar dates."],
  jwt: ["JWT decoder", "Inspect the header, payload and expiry of a token."],
  "word-counter": ["Word counter", "Count words, characters and reading time."],
  "icon-set": ["App icon generator", "Make icon sets for PWA, Expo and Android."],
  uuid: ["UUID generator", "Create one or more version 4 identifiers."],
  "hex-color": ["Random colors", "Generate hex codes with a live swatch for each."],
  "hex-string": ["Hex strings", "Generate random bytes as hexadecimal text."],
  "lorem-ipsum": ["Lorem ipsum", "Fill a layout with placeholder paragraphs."],
  name: ["Random names", "Create sample names for a design or dataset."],
  email: ["Sample emails", "Generate email addresses for mock data."],
  "phone-number": ["Phone numbers", "Generate sample numbers for forms and layouts."],
  "ip-address": ["IP addresses", "Create sample network addresses for testing."],
  "mac-address": ["MAC addresses", "Generate sample device identifiers."],
  "credit-card": ["Test card numbers", "Create test values for checkout forms."],
  date: ["Random dates", "Pick dates within a range you set."],
  "app-name-generator": ["App names", "Brainstorm names from a word or idea."],
  "shader-fn-lib": ["Shader functions", "Look up GLSL functions and copy short examples."],
};

const featured = ["convert", "json-format", "color", "uppercase", "audio", "password", "resize", "diff", "palette"];

function entry(tool: Tool, group: string) {
  const id = tool.href.split("/").pop()!;
  const [name, summary] = labels[id] ?? [tool.title, tool.description];
  const terms = [name, summary, tool.title, tool.keywords, tool.href].join(" ").toLowerCase();
  return { ...tool, id, group, name, summary, terms };
}

export const catalog = toolCategories.flatMap(({ tools, id }) => tools.map((tool) => entry(tool, id)));
export type Entry = (typeof catalog)[number];

const rank = ({ id }: Entry) => featured.includes(id) ? featured.indexOf(id) : featured.length;
export const directory = [...catalog].sort((a, b) => rank(a) - rank(b));

export function currentTool(path: string) {
  return catalog.find((tool) => tool.href === path || tool.variants?.some((v) => v.href === path))
    ?? catalog.find((tool) => path.startsWith(tool.href + "/"));
}
