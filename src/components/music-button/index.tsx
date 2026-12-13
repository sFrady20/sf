"use client";

import { useEffect, useRef, useState } from "react";

export function MusicButton({ src }: { src: string }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);

  function toggle() {
    const audio = ref.current;
    if (!audio) return;
    if (audio.paused) {
      setError(false);
      audio.play().catch(() => setError(true));
    } else audio.pause();
  }

  useEffect(() => {
    window.addEventListener("sf26:music-toggle", toggle);
    return () => window.removeEventListener("sf26:music-toggle", toggle);
  }, []);

  const title = error ? "Audio unavailable. Retry" : playing ? "Pause music" : "Play my theme song";
  return (
    <>
      <audio
        ref={ref}
        src={src}
        preload="none"
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
      />
      <button
        className="sound round"
        aria-label={title}
        title={title}
        onClick={toggle}
        aria-pressed={playing}
      >
        {error ? (
          <i className="icon-[lucide--volume-x]" />
        ) : (
          [6, 14, 21, 11, 16, 7].map((height, i) => (
            <span key={i} style={{ height, animationDelay: -i * 0.23 + "s" }} />
          ))
        )}
      </button>
    </>
  );
}
