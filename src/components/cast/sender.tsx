"use client";

import { CAST_APP_ID, CAST_NAMESPACE } from "@/vars";
import Script from "next/script";
import { useEffect, useState } from "react";

async function castShader(path: string) {
  const context = cast.framework.CastContext.getInstance();
  let session = context.getCurrentSession();
  if (!session) {
    const error = await context.requestSession();
    if (error) throw error;
    session = context.getCurrentSession();
  }
  if (!session) throw new Error("No Cast session");

  const supportsShaders = session.getSessionObj().namespaces?.some(({ name }) => name === CAST_NAMESPACE);
  if (supportsShaders) {
    const error = await session.sendMessage(CAST_NAMESPACE, { path });
    if (error) throw error;
  } else {
    // Older versions of our receiver intercept a media load to route to the shader.
    const info = new chrome.cast.media.MediaInfo(`shader/${path}`, "video/mp4");
    const error = await session.loadMedia(new chrome.cast.media.LoadRequest(info));
    if (error) throw error;
  }
}

export function CastButton({ path, onStatus }: { path: string; onStatus: (text: string) => void }) {
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const previous = window.__onGCastApiAvailable;
    function init(available: boolean) {
      if (!available || !window.cast?.framework?.CastContext) return;
      const context = cast.framework.CastContext.getInstance();
      context.setOptions({
        receiverApplicationId: CAST_APP_ID,
        autoJoinPolicy: chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED,
      });
      setReady(true);
    }
    window.__onGCastApiAvailable = init;
    // On client-side navigation the SDK may already be loaded.
    if (window.cast?.framework?.CastContext) init(true);
    return () => { window.__onGCastApiAvailable = previous; };
  }, []);

  async function send() {
    setBusy(true);
    onStatus("");
    try {
      await castShader(path);
      onStatus("Shader sent to Chromecast.");
    } catch (error) {
      const code = typeof error === "object" && error && "code" in error ? error.code : error;
      if (code !== "cancel") onStatus("Couldn’t cast this shader. Try connecting again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Script src="https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1" />
      {ready && (
        <button type="button" aria-label="Cast to Chromecast" onClick={send} disabled={busy}>
          <i className="icon-[lucide--cast]" />{busy ? "Connecting…" : "Cast"}
        </button>
      )}
    </>
  );
}
