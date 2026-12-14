import Link from "next/link";
import type { ReactNode } from "react";
import { ToolSwitcher } from "./switcher";

export function ToolShell({ children }: { children: ReactNode }) {
  return (
    <div className="tool-workspace">
      <nav aria-label="Tool navigation" className="tool-nav">
        <Link href="/tools" className="text-link back">
          <i className="icon-[lucide--arrow-left]" /> All tools
        </Link>
        <ToolSwitcher />
      </nav>
      {children}
    </div>
  );
}
