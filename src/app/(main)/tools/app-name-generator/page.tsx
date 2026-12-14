import { ToolShell } from "../shell";
import { ToolHeader } from "../ui";
import { AppNames } from "./components";

export const metadata = {
  title: "App Name Generator — Steven Frady",
  description: "Generate short project names from a word or phrase.",
  alternates: { canonical: "/tools/app-name-generator" },
};

export default function AppNamePage() {
  return (
    <ToolShell>
      <div className="flex flex-col gap-8">
        <ToolHeader title="App name generator" description="Start with a word or two. Mix them with a set of endings and copy the names you like." />
        <AppNames />
      </div>
    </ToolShell>
  );
}
