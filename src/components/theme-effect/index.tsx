"use client";

import {
  useCallback,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useMediaQuery } from "usehooks-ts";
import { usePathname } from "next/navigation";
import { Liquid, supportsHtmlInCanvas } from "@/components/canvasui/Liquid";
import { Blaze } from "@/components/canvasui/Blaze";
import { Clouds } from "@/components/canvasui/Clouds";
import { Glitch } from "@/components/canvasui/Glitch";
import { ForceField } from "@/components/canvasui/ForceField";
import { DecryptReveal } from "@/components/canvasui/DecryptReveal";
import { Droplets } from "@/components/canvasui/Droplets";

//per-theme html-in-canvas effects. content stays live, chrome (header/menu/
//palette) sits outside on higher z so it never gets warped

const emptySubscribe = () => () => {};

// Read the provider's resolved theme on the first client render so a direct
// source link lands in the right scroll container from the start.
function readTheme() {
  const cls = Array.from(document.documentElement.classList).find((c) => c.startsWith("theme-"));
  return cls?.slice("theme-".length) ?? null;
}

function subscribeTheme(notify: () => void) {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

export function PageThemeEffect({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const supported = useSyncExternalStore(emptySubscribe, supportsHtmlInCanvas, () => false);
  if (pathname.startsWith("/shaders/")) {
    return supported ? <ShaderPageEffect>{children}</ShaderPageEffect> : children;
  }
  return <ThemeEffect enabled={supported}>{children}</ThemeEffect>;
}

// Move the whole page between effect wrappers without remounting the player,
// its recording stream, the expanded source, or the footer.
function ShaderPageEffect({ children }: { children: ReactNode }) {
  const [target] = useState(() => document.createElement("div"));
  const position = useRef<number | null>(null);
  const attach = useCallback((slot: HTMLDivElement | null) => {
    if (!slot) return;
    slot.appendChild(target);
    // Illustrated themes scroll within the capture. Plain themes scroll the document.
    const viewport = slot.closest("[data-canvasui-content]") ?? document.documentElement;
    if (position.current !== null) {
      viewport.scrollTo({ top: position.current, behavior: "instant" });
    } else if (location.hash === "#source") {
      // Hydration can interrupt the browser's initial smooth jump to the code.
      target.querySelector("#source")?.scrollIntoView({ behavior: "instant" });
    }
    return () => { position.current = viewport.scrollTop; };
  }, [target]);

  return (
    <>
      <ThemeEffect><div ref={attach} /></ThemeEffect>
      {createPortal(children, target)}
    </>
  );
}

function ThemeEffect({ children, enabled = true }: { children: ReactNode; enabled?: boolean }) {
  const theme = useSyncExternalStore(subscribeTheme, readTheme, () => null);
  //bigger screens can take a bigger show
  const desktop = useMediaQuery("(min-width: 768px)", {
    initializeWithValue: false,
  });

  if (!enabled || !theme) return <>{children}</>;

  //the wrapper becomes the viewport and content scrolls inside it. the bg
  //lives out here, the effect paints it under the shaders itself
  const cls = "h-svh w-full bg-background";

  const inner = <div className="min-h-full">{children}</div>;

  switch (theme) {
    // An aperture overhead, a responsive membrane around the pointer.
    case "alien":
      return (
        <ForceField
          className={cls}
          shape="hexagon"
          color={[0.035, 0.76, 0.59]}
          edgeColor={[0.63, 1, 0.84]}
          opacity={0.94}
          cellScale={desktop ? 17 : 11}
          gridOpacity={0.075}
          flashIntensity={0}
          lineWidth={0.018}
          gridReveal="both"
          gridRevealStrength={0.85}
          gridRevealRadius={desktop ? 174 : 112}
          gridFade={0.95}
          hoverRadius={desktop ? 134 : 92}
          hoverGlow={0.32}
          hoverCharge={0.6}
          flowIntensity={0.36}
          edgeGlow={0.22}
          haze={0}
          tint={0.48}
          grain={0.055}
          bloom={0.72}
          bloomThreshold={0.2}
          rippleIntensity={0.56}
          rippleWidth={desktop ? 0.054 : 0.07}
          rippleSpeed={desktop ? 0.73 : 1.06}
          rippleDuration={desktop ? 1.7 : 1.35}
          rippleMaxRadius={desktop ? 1.25 : 1.45}
          impactRadius={0.26}
          refraction={desktop ? 22 : 13}
          aberration={0.65}
        >
          {inner}
        </ForceField>
      );

    // Two depths of digital rain. Point or tap to uncover the live picture.
    case "matrix":
      return (
        <DecryptReveal
          className={cls}
          radius={desktop ? 220 : 136}
          cell={desktop ? 21 : 17}
        >
          {inner}
        </DecryptReveal>
      );

    case "night":
      return (
        <Clouds
          moonlit
          className={cls}
          speed={1}
          wind={1}
          windRadius={desktop ? 126 : 84}
          quality={desktop ? 0.6 : 0.5}
        >
          {inner}
        </Clouds>
      );

    //rain on the window, wipe it with the cursor. heavy vignette and a
    //cold tint keep it moody
    case "rain":
      return (
        <Droplets
          className={cls}
          intensity={0.6}
          speed={0.7}
          scale={0.45}
          refraction={0.25}
          blur={0.25}
          vignette={0.45}
          staticDrops={0.3}
          tint={[0.45, 0.55, 0.75]}
          tintStrength={0.3}
        >
          {inner}
        </Droplets>
      );

    //rosy liquid, softer and rounder than alien
    case "holiday-valentine":
      return (
        <Liquid
          className={cls}
          color={[0.98, 0.42, 0.6]}
          simResolution={96}
          dyeResolution={256}
          intensity={1}
          blend={4}
          distortion={0.3}
          curl={1.5}
          radius={0.45}
          densityDissipation={0.965}
        >
          {inner}
        </Liquid>
      );

    //red sparks in blue smoke, close enough to fireworks
    case "holiday-independence":
      return (
        <Blaze
          className={cls}
          sparkColor={[0.95, 0.3, 0.3]}
          smokeColor={[0.3, 0.4, 0.95]}
          height={0.85}
          sparks={0.7}
          sparkSize={1.3}
          sparkDensity={0.9}
          layers={4}
          smoke={0.2}
          glow={0.8}
          distortion={0.2}
          speed={1.1}
        >
          {inner}
        </Blaze>
      );

    //haunted broadcast, bursts every few seconds
    case "holiday-halloween":
      return (
        <Glitch
          className={cls}
          intensity={0.9}
          interval={7}
          duration={0.35}
          slices={14}
          shift={28}
          rgbShift={4}
          blocks={0.5}
          noise={0.5}
        >
          {inner}
        </Glitch>
      );

    //cold white mist you can part with the cursor
    case "holiday-christmas":
      return (
        <Clouds
          className={cls}
          color={[0.92, 0.96, 1]}
          opacity={0.55}
          cover={0.12}
          density={2.2}
          speed={0.4}
          shading={0.12}
          wind={0.7}
        >
          {inner}
        </Clouds>
      );

    //light/dark/system stay clean
    default:
      return <>{children}</>;
  }
}
