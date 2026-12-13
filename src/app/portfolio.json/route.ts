import { experienceList, education } from "@/data/experience";
import { origin, person, practice, resume, role } from "@/data/profile";
import { poster, projectPath, projects } from "@/data/projects";
import { shaderData } from "@/data/shaders";

export const dynamic = "force-static";

export function GET() {
  return Response.json({
    person,
    role,
    practice,
    resume,
    education,
    experience: experienceList,
    projects: projects.map((p) => ({
      name: p.name,
      description: p.summary,
      category: p.category,
      credit: p.credit,
      year: p.year,
      stack: p.stack,
      url: origin + projectPath(p),
      website: p.url,
      source: p.source,
      image: origin + poster(p),
      notes: p.notes.map(([title, text]) => ({ title, text })),
    })),
    shaders: Object.entries(shaderData).map(([path, data]) => ({
      ...data,
      url: origin + "/shaders/" + path,
    })),
    tools: origin + "/tools",
  });
}
