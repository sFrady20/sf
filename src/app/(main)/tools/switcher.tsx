"use client";

import { usePathname, useRouter } from "next/navigation";
import { toolCategories } from "@/data/tools";
import { catalog, currentTool } from "./catalog";
import { SaveTool, useSavedTools } from "./saved";

export function ToolSwitcher() {
  const tool = currentTool(usePathname());
  const { saved, toggle } = useSavedTools();
  const router = useRouter();
  return (
    <div className="tool-nav-actions">
      <label className="tool-switch">
        Switch tool <i className="icon-[lucide--chevron-down]" />
        <select
          aria-label="Switch tool"
          value={tool?.href ?? ""}
          onChange={(e) => router.push(e.target.value)}
        >
          <option disabled value="">Switch tool</option>
          {toolCategories.map((group) => (
            <optgroup key={group.id} label={group.label}>
              {catalog.filter((item) => item.group === group.id).map((item) => (
                <option key={item.id} value={item.href}>{item.name}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      {tool && <SaveTool name={tool.name} active={saved.includes(tool.id)} toggle={() => toggle(tool.id)} />}
    </div>
  );
}
