import { Shader } from "@/components/shader";
import screensaver from "@/shaders/genuary/2024/6.frag.glsl";
import vhs from "@/shaders/genuary/2022/18.frag.glsl";
import wobble from "@/shaders/genuary/2024/13.frag.glsl";
import tau from "@/shaders/genuary/2025/10.frag.glsl";

const programs = {
  "genuary/2024/6": screensaver,
  "genuary/2022/18": vhs,
  "genuary/2024/13": wobble,
  "genuary/2025/10": tau,
};

export default function Player({ path, paused }: { path: keyof typeof programs; paused: boolean }) {
  return <Shader frag={programs[path]} paused={paused} className="absolute inset-0" />;
}
