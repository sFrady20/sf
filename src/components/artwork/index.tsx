"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { shaderData } from "@/data/shaders";

// The gallery still covers startup and stays visible without WebGL.
const Player = dynamic(() => import("./player"), { ssr: false });
const selection = [
  "genuary/2024/13",
  "genuary/2025/10",
  "genuary/2024/6",
  "genuary/2022/18",
] as const;

type Playback = "poster" | "playing" | "paused" | "unavailable";

function startPlayback(): Playback {
  const gl = document.createElement("canvas").getContext("webgl2");
  if (!gl) return "unavailable";
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return "playing";
}

export function Artwork() {
  const [index, setIndex] = useState(0);
  const [playback, setPlayback] = useState<Playback>("poster");
  const playing = playback === "playing";
  const path = selection[index];

  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    if (!reduced.matches) setPlayback(startPlayback());
    const stop = () => {
      if (reduced.matches) setPlayback((mode) => mode === "playing" ? "paused" : mode);
    };
    reduced.addEventListener("change", stop);
    return () => reduced.removeEventListener("change", stop);
  }, []);

  function step(delta: number) {
    setIndex((current) => (current + delta + selection.length) % selection.length);
    if (playback === "paused") setPlayback("poster");
  }

  function togglePlayback() {
    if (playback === "poster") setPlayback(startPlayback());
    else setPlayback(playing ? "paused" : "playing");
  }

  return (
    <div className="art" role="group" aria-label="Featured shaders">
      <div className="artwork" aria-hidden="true">
        <Image
          src={"/shaders/" + path + ".png"}
          alt=""
          fill
          sizes="(max-width: 760px) 100vw, 72vw"
          preload={index === 0}
        />
        {(playing || playback === "paused") && (
          <Player key={path} path={path} paused={!playing} />
        )}
      </div>
      <div className="art-bar">
        <Link href={"/shaders/" + path} className="art-info micro" aria-live="polite">
          <span className="status" /> {shaderData[path].title}
          <i className="icon-[lucide--arrow-up-right]" />
        </Link>
        <div className="art-controls">
          <button className="round" onClick={() => step(-1)} aria-label="Previous shader">
            <i className="icon-[lucide--chevron-left]" />
          </button>
          {playback !== "unavailable" ? (
            <button
              className="round"
              onClick={togglePlayback}
              aria-label={playing ? "Pause shader" : "Play shader"}
            >
              <i className={playing ? "icon-[ri--pause-fill]" : "icon-[ri--play-fill]"} />
            </button>
          ) : (
            <span role="status" className="micro">
              WebGL unavailable
            </span>
          )}
          <button className="round" onClick={() => step(1)} aria-label="Next shader">
            <i className="icon-[lucide--chevron-right]" />
          </button>
        </div>
      </div>
    </div>
  );
}

const localTime = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
});

export function FairfaxTime() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const update = () => setTime(localTime.format(Date.now()));
    update();
    const timer = setInterval(update, 10000);
    return () => clearInterval(timer);
  }, []);
  return <span>{time}</span>;
}
