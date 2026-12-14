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
    //teal energy shield, hex lattice charges near the cursor and
    //clicks set off shockwaves
    case "alien":
      return (
        <ForceField
          className={cls}
          shape="hexagon"
          color={[0.1, 0.62, 0.58]}
          edgeColor={[0.5, 0.95, 0.88]}
          opacity={0.85}
          cellScale={18}
          //no lattice at rest - clicks are the only thing that draw it
          gridOpacity={0}
          flashIntensity={0}
          lineWidth={0.014}
          gridReveal="click"
          gridRevealStrength={1.6}
          hoverRadius={520}
          tint={0.08}
          grain={0.15}
          //clicks hit harder on desktop - wider, further, more push
          rippleIntensity={desktop ? 0.18 : 0.12}
          rippleWidth={desktop ? 0.08 : 0.045}
          rippleSpeed={desktop ? 0.65 : 0.5}
          rippleDuration={desktop ? 2.2 : 1.6}
          rippleMaxRadius={desktop ? 1.4 : 0.85}
          impactRadius={desktop ? 0.26 : 0.16}
          refraction={desktop ? 36 : 26}
        >
          {inner}
        </ForceField>
      );

    //gold flame low on the screen, more embers than inferno
    case "gold":
      return (
        <Blaze
          className={cls}
          sparkColor={[1, 0.76, 0.22]}
          smokeColor={[0.85, 0.6, 0.18]}
          height={0.5}
          sparks={0.45}
          sparkDensity={1.3}
          layers={3}
          smoke={0.35}
          glow={1.3}
          distortion={0.4}
          distortionScale={0.55}
          speed={0.85}
        >
          {inner}
        </Blaze>
      );

    //the page is cipher text until the cursor decrypts it
    case "matrix":
      return (
        <DecryptReveal
          className={cls}
          radius={640}
          softness={0.7}
          cell={11}
          color="#3ddc74"
          background="#0c130d"
          colored={0.9}
          scramble={0.12}
          scrambleSpeed={8}
          edgeGlow={2}
          edgeTint={0.8}
          aberration={8}
          passthrough={0.12}
          charset="ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉ0123456789"
        >
          {inner}
        </DecryptReveal>
      );

    //moonlit clouds creeping across a night sky
    case "night":
      return (
        <Clouds
          className={cls}
          color={[0.2, 0.22, 0.36]}
          opacity={0.4}
          cover={0.05}
          density={2.6}
          speed={0.22}
          scale={0.55}
          shading={0.55}
          shadow={0.22}
          shadowSoftness={1}
          wind={1}
          windRadius={110}
          quality={0.6}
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
