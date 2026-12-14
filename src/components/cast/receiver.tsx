"use client";

import type * as Receiver from "chromecast-caf-receiver/cast.framework";
import type { LoadRequestData } from "chromecast-caf-receiver/cast.framework.messages";
import { CAST_NAMESPACE } from "@/vars";
import { isShaderPath } from "@/lib/shader-source";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";

export function CastReceiverProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const started = useRef(false);
  const [failed, setFailed] = useState(false);

  function showShader(path: unknown) {
    if (typeof path === "string" && isShaderPath(path)) router.replace("/cast/shader/" + path);
  }

  function start() {
    if (started.current) return;
    const framework = window.cast?.framework as unknown as typeof Receiver;
    if (!framework?.CastReceiverContext) return setFailed(true);
    const context = framework.CastReceiverContext.getInstance();
    context.addCustomMessageListener(CAST_NAMESPACE, ({ data }) => {
      if (data && typeof data === "object" && "path" in data) showShader(data.path);
    });
    // Accept LOAD from older senders without trying to play GLSL as a movie.
    context.getPlayerManager().setMessageInterceptor(framework.messages.MessageType.LOAD, (request) => {
      const media = (request as LoadRequestData).media;
      const id = media?.contentId || media?.entity;
      if (id?.startsWith("shader/")) showShader(id.slice("shader/".length));
      return null;
    });
    context.start();
    started.current = true;
  }

  return (
    <>
      <Script
        src="https://www.gstatic.com/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js"
        onReady={start}
        onError={() => setFailed(true)}
      />
      {failed ? <p role="alert">Unable to start the Cast receiver.</p> : children}
    </>
  );
}
