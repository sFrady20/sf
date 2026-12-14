import { ToolShell } from "../shell";
import { ToolHeader } from "../ui";
import { FunctionLibrary } from "./components";

export const metadata = {
  title: "GLSL Function Library — Steven Frady",
  description: "Find built-in GLSL functions for interpolation, vector math and procedural patterns.",
  alternates: { canonical: "/tools/shader-fn-lib" },
};

export default function ShaderFunctions() {
  return (
    <ToolShell>
      <div className="flex flex-col gap-8">
        <ToolHeader title="Shader functions" description="Search GLSL built-ins by name or use. Each example is a standalone expression you can copy into your code." />
        <FunctionLibrary />
      </div>
    </ToolShell>
  );
}
