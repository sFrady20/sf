"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { Shader } from "@/components/shader";
import { useWebGL2 } from "@/components/shader/use-webgl";
import { CastButton } from "@/components/cast/sender";
import { CopyToClipboard, CopyToClipboardIcon } from "@/components/copy-to-clipboard";
import { useCanvasRecorder } from "@/utils/use-canvas-recorder";
import { shaderSourceUrl } from "@/lib/shader-source";

const recordLabels = {
  idle: "Record",
  starting: "Starting…",
  recording: "Save recording",
  saving: "Saving…",
};

export function ShaderStage({ path, frag, title, subtitle, poster }: {
  path: string;
  frag: string;
  title: string;
  subtitle: string;
  poster?: string;
}) {
  const webgl = useWebGL2();
  const stage = useRef<HTMLDivElement>(null);
  const recording = useCanvasRecorder(stage, path.replaceAll("/", "-"));
  const [castStatus, setCastStatus] = useState("");

  return (
    <>
      <div ref={stage} className="shader-stage" data-canvasui-clear="">
        {webgl && <Shader frag={frag} className="absolute inset-0" />}
        {webgl === false && poster && <Image src={poster} alt="" fill sizes="100vw" className="object-cover" />}
      </div>
      <div className="shader-intro">
        <div className="frame shader-caption">
          <div>
            <p className="micro">{subtitle}</p>
            <h1>{title}</h1>
          </div>
          <div className="shader-actions">
            {webgl && (
              <button
                type="button"
                onClick={() => { setCastStatus(""); recording.toggle(); }}
                disabled={recording.state === "starting" || recording.state === "saving"}
                data-recording={recording.state !== "idle"}
              >
                <i className={recording.state === "idle" ? "icon-[lucide--circle-dot]" : "icon-[ri--stop-fill]"} />
                {recordLabels[recording.state]}
              </button>
            )}
            <CastButton path={path} onStatus={setCastStatus} />
            <a href="#source">View code <i className="icon-[lucide--arrow-down]" /></a>
            <span role="status">{castStatus || recording.error || (webgl === false && "WebGL unavailable")}</span>
          </div>
        </div>
      </div>
    </>
  );
}

export function CodePanel({ path, source, children }: {
  path: string;
  source: string;
  children: ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const code = useRef<HTMLPreElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const pre = code.current;
    if (!pre || expanded) return;
    const observer = new ResizeObserver(() => setOverflows(pre.scrollHeight > pre.clientHeight + 1));
    observer.observe(pre);
    if (pre.firstElementChild) observer.observe(pre.firstElementChild);
    return () => observer.disconnect();
  }, [expanded]);

  function toggle() {
    if (expanded) panel.current?.scrollIntoView({ block: "start", behavior: "instant" });
    setExpanded(!expanded);
  }

  return (
    <div ref={panel} className="shader-panel">
      <div className="shader-toolbar">
        <span className="shader-file"><i className="icon-[lucide--file-code-2]" />{path}.frag.glsl</span>
        <div>
          <CopyToClipboard content={source} material="ghost" className="shader-copy" aria-label="Copy code">
            <CopyToClipboardIcon />
            <span className="group-data-[copied=true]:hidden">Copy code</span>
            <span className="hidden group-data-[copied=true]:inline">Copied</span>
          </CopyToClipboard>
          <a href={shaderSourceUrl(path)} target="_blank" rel="noopener noreferrer" aria-label="View source on GitHub">
            <i className="icon-[ri--github-fill]" />GitHub<i className="icon-[lucide--arrow-up-right]" />
          </a>
        </div>
      </div>
      <pre id="shader-code" ref={code} data-expanded={expanded} data-overflows={overflows}>
        {children}
      </pre>
      {overflows && (
        <button
          type="button"
          className="shader-expand"
          aria-controls="shader-code"
          aria-expanded={expanded}
          onClick={toggle}
        >
          {expanded ? "Collapse code" : "Show full code"}
          <i className={expanded ? "icon-[lucide--chevron-up]" : "icon-[lucide--chevron-down]"} />
        </button>
      )}
    </div>
  );
}
