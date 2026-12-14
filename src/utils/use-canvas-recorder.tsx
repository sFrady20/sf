"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

function release(recorder: MediaRecorder) {
  recorder.stream.getTracks().forEach((track) => track.stop());
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name + (blob.type.startsWith("video/mp4") ? ".mp4" : ".webm");
  link.click();
  // Let the browser start reading the file before releasing the URL.
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function useCanvasRecorder(stage: RefObject<HTMLElement | null>, filename: string) {
  const current = useRef<MediaRecorder | null>(null);
  const [state, setState] = useState<"idle" | "starting" | "recording" | "saving">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    // Some encoders buffer all chunks until stop. Still allow saving in that case.
    if (state !== "starting") return;
    const timer = setTimeout(() => setState("recording"), 1500);
    return () => clearTimeout(timer);
  }, [state]);

  useEffect(() => () => {
    const recorder = current.current;
    if (!recorder) return;
    current.current = null;
    if (recorder.state !== "inactive") recorder.stop();
    release(recorder);
  }, []);

  function toggle() {
    setError("");
    const active = current.current;
    if (active) {
      if (state === "recording" && active.state === "recording") {
        setState("saving");
        active.stop();
      }
      return;
    }

    const canvas = stage.current?.querySelector("canvas");
    if (!canvas?.width || !canvas.height || stage.current?.querySelector("[data-canvasui-clear] > i")) {
      setError("The shader is still loading. Try again in a moment.");
      return;
    }
    if (!canvas.captureStream || typeof MediaRecorder === "undefined") {
      setError("This browser doesn’t support canvas recording.");
      return;
    }

    let stream: MediaStream | undefined;
    try {
      const mimeType = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm", "video/mp4"]
        .find((type) => MediaRecorder.isTypeSupported(type));
      if (!mimeType) {
        setError("This browser can’t record WebM or MP4 video.");
        return;
      }
      stream = canvas.captureStream(60);
      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 5_000_000 });
      const chunks: Blob[] = [];
      recorder.ondataavailable = ({ data }) => {
        if (!data.size || current.current !== recorder) return;
        chunks.push(data);
        if (chunks.length === 1 && recorder.state === "recording") setState("recording");
      };
      recorder.onerror = () => {
        if (current.current !== recorder) return;
        current.current = null;
        release(recorder);
        setState("idle");
        setError("Recording stopped unexpectedly. Try again.");
      };
      recorder.onstop = () => {
        if (current.current !== recorder) return;
        current.current = null;
        release(recorder);
        setState("idle");
        if (chunks.length) download(new Blob(chunks, { type: mimeType }), filename);
        else setError("No frames were recorded. Try a longer recording.");
      };
      // Stopping before the first chunk can produce a header-only WebM.
      recorder.start(500);
      current.current = recorder;
      setState("starting");
    } catch {
      stream?.getTracks().forEach((track) => track.stop());
      setError("Couldn’t start recording. Check your browser’s video support.");
    }
  }

  return { toggle, state, error };
}
