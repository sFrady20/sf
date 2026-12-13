import { experienceList, education } from "@/data/experience";
import { email, intro, origin, practice, resume, role } from "@/data/profile";
import { projectPath, projects } from "@/data/projects";

export const dynamic = "force-static";

export function GET() {
  const lines = [
    "# Steven Frady",
    "",
    "> " + role + ". " + intro,
    "",
    practice,
    "",
    "## Profile",
    "",
    "- [Portfolio](" + origin + ")",
    "- [Résumé](" + resume + ")",
    "- [Email](mailto:" + email + ")",
    "- [Full portfolio as JSON](" + origin + "/portfolio.json)",
    "",
    "## Work",
    "",
    ...projects.map((p) => `- [${p.name}](${origin}${projectPath(p)}) — ${p.summary}`),
    "",
    "## Experience",
    "",
    ...experienceList.map((e) => `- ${e.place}, ${e.position} (${e.years}). ${e.work}`),
    "- " + education.school + ", " + education.degree + " (" + education.years + ")",
    "",
    "## More",
    "",
    "- [GLSL gallery](" + origin + "/shaders)",
    "- [Developer tools](" + origin + "/tools)",
    "",
  ];
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
