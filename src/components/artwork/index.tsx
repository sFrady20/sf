"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { shaderData } from "@/data/shaders";

// Keep WebGL and the original programs off the initial page load. The stills
// are Steven’s gallery captures, including in browsers without WebGL.
const Player = dynamic(() => import("./player"), { ssr: false });
const selection = [
  "genuary/2024/6",
  "genuary/2022/18",
  "genuary/2024/13",
  "genuary/2025/10",
] as const;

export function Artwork() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [available, setAvailable] = useState(true);
  const path = selection[index];

  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => {
      if (reduced.matches) setPlaying(false);
    };
    reduced.addEventListener("change", stop);
    return () => reduced.removeEventListener("change", stop);
  }, []);

  function step(delta: number) {
    setIndex((index + delta + selection.length) % selection.length);
    if (!playing) setStarted(false);
  }

  function play() {
    if (!started) {
      const gl = document.createElement("canvas").getContext("webgl2");
      if (!gl) return setAvailable(false);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      setStarted(true);
    }
    setPlaying(!playing);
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
        {started && <Player key={path} path={path} paused={!playing} />}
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
          {available ? (
            <button
              className="round"
              onClick={play}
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
