"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { MAX_DPR } from "./quality";
import { paintCapture, watchNested } from "./nested";

export type ForceFieldShape = "hexagon" | "triangle" | "square";

export type ForceFieldGridReveal = "always" | "hover" | "click" | "both";

export interface ForceFieldOptions {
  /** Cell shape of the energy lattice. */
  shape?: ForceFieldShape;
  /** Field color as [r, g, b] in 0-1 range. */
  color?: [number, number, number];
  /** Color of the dissolve edge glow as [r, g, b] in 0-1 range. */
  edgeColor?: [number, number, number];
  /** Overall field opacity (0 to 1). */
  opacity?: number;
  /** Cells across the shorter screen axis (4 to 80). */
  cellScale?: number;
  /** Thickness of the lattice lines (0.005 to 0.2). */
  lineWidth?: number;
  /** Brightness of the lattice grid (0 to 1). */
  gridOpacity?: number;
  /** How the lattice is revealed: always visible, near the cursor, by click ripples, or both. */
  gridReveal?: ForceFieldGridReveal;
  /** Brightness of the revealed lattice in hover/click/both modes (0 to 3). */
  gridRevealStrength?: number;
  /** Radius of the hover reveal in CSS pixels (60 to 800). */
  gridRevealRadius?: number;
  /** Fade smoothness of the reveal edge (0.02 to 1). */
  gridFade?: number;
  /** Random per-cell flash speed (0 to 4). */
  flashSpeed?: number;
  /** Random per-cell flash brightness (0 to 1). */
  flashIntensity?: number;
  /** Scale of the drifting energy noise (0.5 to 12). */
  flowScale?: number;
  /** Drift speed of the energy noise (0 to 4). */
  flowSpeed?: number;
  /** Brightness of the energy noise (0 to 4). */
  flowIntensity?: number;
  /** Glow creeping in from the screen edges, the fresnel analog (0 to 4). */
  edgeGlow?: number;
  /** How far the edge glow reaches into the screen (0.02 to 0.6). */
  edgeFalloff?: number;
  /** Reveal progress. 1 is fully materialized, 0 is gone (noise dissolve). */
  reveal?: number;
  /** Scale of the dissolve noise (0.5 to 12). */
  dissolveScale?: number;
  /** Width of the burning dissolve edge (0.005 to 0.2). */
  dissolveWidth?: number;
  /** Brightness of the dissolve edge (0 to 12). */
  dissolveGlow?: number;
  /** Expansion speed of click ripples in screens per second (0.1 to 4). */
  rippleSpeed?: number;
  /** Ring thickness of click ripples (0.01 to 0.4). */
  rippleWidth?: number;
  /** How softly ripple rings feather into the page, 0 is tight, 1 is airy (0 to 1). */
  rippleBlend?: number;
  /** Lifetime of one ripple in seconds (0.3 to 5). */
  rippleDuration?: number;
  /** Brightness of ripples and impact flashes (0 to 8). */
  rippleIntensity?: number;
  /** Max radius a ripple can reach, in screens (0.1 to 2). */
  rippleMaxRadius?: number;
  /** Radius of the cell flash burst around an impact (0 to 0.5). */
  impactRadius?: number;
  /** How much ripples push the page outward and warp the lattice (0 to 60). */
  refraction?: number;
  /** Chromatic aberration inside refracted rings (0 to 8). */
  aberration?: number;
  /** Living heat-haze shimmer that warps the page beneath the field (0 to 2). */
  haze?: number;
  /** Lattice reacts to the page: cells over bright content glow brighter (0 to 1). */
  pageReact?: number;
  /** Tints the page toward the field color, like looking through the shield (0 to 1). */
  tint?: number;
  /** Glow following the cursor (0 to 3). */
  hoverGlow?: number;
  /** Radius of the cursor glow in CSS pixels (40 to 600). */
  hoverRadius?: number;
  /** Cells light up when the cursor crosses them (0 to 2). */
  hoverCharge?: number;
  /** Fade the field out around the cursor instead of intensifying it. */
  hideOnHover?: boolean;
  /** How much the page dims beneath the field (0 to 1). */
  dim?: number;
  /** Bloom amount applied to bright field energy (0 to 3). */
  bloom?: number;
  /** Bloom brightness cutoff (0 to 1). */
  bloomThreshold?: number;
  /** Animated film grain over the field (0 to 1). */
  grain?: number;
  /** Spawn ripples on click (default true). */
  clickRipples?: boolean;
  /** Called with the impact position in CSS pixels after each click. */
  onHit?: (x: number, y: number) => void;
}

export interface ForceFieldElements {
  /** Canvas with layoutsubtree that hosts the HTML content. */
  source: HTMLCanvasElement;
  /** The element inside the source canvas that gets captured. */
  content: HTMLElement;
  /** Canvas the WebGL effect renders to. */
  output: HTMLCanvasElement;
}

export interface ForceFieldInstance {
  /** Update effect options live. */
  setOptions: (options: ForceFieldOptions) => void;
  /** Spawn a ripple at CSS pixel coordinates relative to the output canvas. */
  impact: (x: number, y: number) => void;
  /** Re-read canvas size. Call when the element is resized. */
  resize: () => void;
  /** Stop the loop and release all GPU resources. */
  destroy: () => void;
}

const MAX_HITS = 10;

const DEFAULTS: Required<Omit<ForceFieldOptions, "onHit">> & {
  onHit: ((x: number, y: number) => void) | null;
} = {
  shape: "hexagon",
  color: [0.15, 0.68, 1],
  edgeColor: [0.5, 0.8, 1],
  opacity: 0.9,
  cellScale: 16,
  lineWidth: 0.03,
  gridOpacity: 0.15,
  gridReveal: "click",
  gridRevealStrength: 1.5,
  gridRevealRadius: 250,
  gridFade: 0.35,
  flashSpeed: 0.6,
  flashIntensity: 0.1,
  flowScale: 3,
  flowSpeed: 0.5,
  flowIntensity: 0,
  edgeGlow: 0.2,
  edgeFalloff: 0.18,
  reveal: 1,
  dissolveScale: 3.5,
  dissolveWidth: 0.05,
  dissolveGlow: 6,
  rippleSpeed: 0.5,
  rippleWidth: 0.045,
  rippleBlend: 1,
  rippleDuration: 1.6,
  rippleIntensity: 0.1,
  rippleMaxRadius: 0.85,
  impactRadius: 0.16,
  refraction: 30,
  aberration: 2.5,
  haze: 0.5,
  pageReact: 0,
  tint: 0.1,
  hoverGlow: 0.25,
  hoverRadius: 350,
  hoverCharge: 1.6,
  hideOnHover: false,
  dim: 0,
  bloom: 1,
  bloomThreshold: 0.3,
  grain: 0.2,
  clickRipples: true,
  onHit: null,
};

type PaintableCanvas = HTMLCanvasElement & {
  onpaint?: (() => void) | null;
  requestPaint?: () => void;
  updateElementGeometry?: (element: Element) => void;
  content?: string;
};

type ElementImageContext = CanvasRenderingContext2D & {
  drawElementImage?: (element: Element, x: number, y: number) => void;
};

const VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
out vec2 vUv;
void main () {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FIELD_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outEmission;
uniform sampler2D uContent;
uniform sampler2D uHero;
uniform vec2 uResolution;
uniform float uTime;
uniform float uShape;
uniform vec3 uColor;
uniform vec3 uEdgeColor;
uniform float uOpacity;
uniform float uCellScale;
uniform float uLineWidth;
uniform float uGridOpacity;
uniform float uGridRevealMode;
uniform float uGridRevealStrength;
uniform float uGridRevealRadius;
uniform float uGridFade;
uniform float uFlashSpeed;
uniform float uFlashIntensity;
uniform float uFlowScale;
uniform float uFlowSpeed;
uniform float uFlowIntensity;
uniform float uEdgeGlow;
uniform float uEdgeFalloff;
uniform float uReveal;
uniform float uDissolveScale;
uniform float uDissolveWidth;
uniform float uDissolveGlow;
uniform vec2 uHitPos[10];
uniform float uHitTime[10];
uniform float uHitStrength[10];
uniform float uRippleSpeed;
uniform float uRippleWidth;
uniform float uRippleDuration;
uniform float uRippleIntensity;
uniform float uRippleMaxRadius;
uniform float uImpactRadius;
uniform float uRippleBlend;
uniform float uRefraction;
uniform float uAberration;
uniform vec2 uMouse;
uniform float uDpr;
uniform float uBar;
uniform bool uShowAperture;
uniform vec4 uArtwork;
uniform float uPresence;
uniform float uPressure;
uniform float uHoverGlow;
uniform float uHoverRadius;
uniform float uHoverCharge;
uniform float uHideOnHover;
uniform float uScroll;
uniform float uHaze;
uniform float uPageReact;
uniform float uTint;
uniform float uDim;
uniform float uHasContent;
uniform float uPageLum;

vec3 mod289v3(vec3 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289v4(vec4 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x){ return mod289v4(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v){
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289v3(i);
  vec4 p = permute(permute(permute(
    i.z + vec4(0.0, i1.z, i2.z, 1.0))
    + i.y + vec4(0.0, i1.y, i2.y, 1.0))
    + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

float hash21(vec2 p){
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

vec4 hexCell(vec2 p){
  const vec2 s = vec2(1.0, 1.7320508);
  vec4 hC = floor(vec4(p, p - 0.5 * s) / s.xyxy) + 0.5;
  vec4 h = vec4(p - hC.xy * s, p - (hC.zw + 0.5) * s);
  bool first = dot(h.xy, h.xy) < dot(h.zw, h.zw);
  vec2 local = first ? h.xy : h.zw;
  vec2 id = first ? hC.xy : hC.zw + 0.5;
  vec2 cell = abs(local);
  float d = max(dot(cell, s * 0.5), cell.x);
  return vec4(d, 0.5, id);
}

vec4 triCell(vec2 p){
  vec2 l = vec2(p.x - p.y * 0.57735027, p.y * 1.15470054);
  vec2 id = floor(l);
  vec2 f = l - id;
  float upper = step(1.0, f.x + f.y);
  vec2 w = vec2(f.x + f.y * 0.5, f.y * 0.8660254);
  w = mix(w, vec2(1.5, 0.8660254) - w, upper);
  float d = min(
    w.y,
    min(
      dot(w, vec2(0.8660254, -0.5)),
      dot(w - vec2(1.0, 0.0), vec2(-0.8660254, -0.5))
    )
  );
  return vec4(0.2886751 - d, 0.2886751, id * 2.0 + vec2(upper, 0.0));
}

vec4 squareCell(vec2 p){
  vec2 id = floor(p);
  vec2 f = fract(p) - 0.5;
  vec2 a = abs(f);
  float d = max(a.x, a.y);
  return vec4(d, 0.5, id);
}

vec4 cellInfo(vec2 p){
  if (uShape < 0.5) return hexCell(p);
  if (uShape < 1.5) return triCell(p);
  return squareCell(p);
}

float cellFlash(vec2 id){
  float rnd = hash21(id);
  float phase = rnd * 6.2831;
  float speed = 0.5 + rnd * 1.5;
  return smoothstep(0.6, 1.0, sin(uTime * uFlashSpeed * speed + phase)) * uFlashIntensity;
}

float halo(float d, float width) {
  return width * width / (width * width + d * d);
}

// A foreshortened aperture peeking out from under the navigation. Keep
// its silhouette sharp against the live page and light the air below it.
vec4 aperture(vec2 frag, float flow) {
  float width = min(uResolution.x * 0.367, uResolution.y * 0.70);
  vec2 p = vec2(frag.x - uResolution.x * 0.72, uResolution.y - uBar - frag.y) / width;
  // Withdraw behind the header when reading the projects or the code.
  float retreat = smoothstep(0.0, width * 0.52, uScroll);
  p.y += retreat * 0.10;
  float mask = (1.0 - smoothstep(1.03, 1.3, abs(p.x)))
             * (1.0 - smoothstep(0.96, 1.35, p.y));
  if (mask <= 0.0) return vec4(0.0);

  float breath = 0.5 + 0.5 * sin(uTime * 1.27);
  float depth = 0.157 + 0.006 * breath;
  vec2 disk = vec2(p.x, p.y / depth);
  float radius = length(disk);
  float px = max(1.0, width * depth / uDpr);
  float angle = atan(disk.x, max(disk.y, 0.001));
  float rim = (radius - 0.725) * px;
  float panels = cos(angle * 114.0 - uTime * 1.5) * smoothstep(0.45, 0.8, radius);
  float lights = smoothstep(0.66, 0.99, panels);
  float arcs = smoothstep(-0.87, -0.68, cos(angle * 28.0 + uTime * 0.52));
  float filament = halo(rim, 0.94) * 1.14
    + halo((radius - 0.64) * px, 0.55) * arcs * 0.37
    + halo((radius - 0.93) * px, 1.04) * lights * 0.82;
  float fringe = halo(rim, 4.8) * 0.45 + halo(rim, 19.0) * 0.17
    + halo((radius - 1.0) * px, 0.64) * 0.27;

  // Project a slowly twisting fan of shafts from the center of the ring.
  float y = max(0.0, p.y);
  float spread = p.x / (0.082 + y * 0.40);
  float cone = exp(-4.4 * y) * (1.0 - smoothstep(0.6, 1.65, abs(spread)));
  float rays = sin(17.0 * spread - uTime * 0.76 + 1.8 * flow)
             + sin(42.0 * spread + uTime * 0.64);
  float beam = cone * (0.33 + 0.18 * breath + 0.11 * rays + flow * 0.33);
  // Suspended points rise along the shafts. The cone narrows as they climb.
  float dust = 0.0;
  if (cone > 0.001) {
    vec2 uv = vec2(spread * 4.0 + rays * 0.04, y * 12.0 + uTime * 0.54);
    float seed = hash21(floor(uv));
    vec2 offset = fract(uv) - 0.2 - 0.6 * vec2(seed, fract(seed * 27.0));
    vec2 delta = offset * width / uDpr * vec2((0.082 + y * 0.40) / 4.0, 1.0 / 12.0);
    dust = exp(-dot(delta, delta) * 0.68) * seed * smoothstep(0.005, 0.28, cone);
  }
  float veil = halo(radius - 0.72, 0.43) * (0.5 + flow) * 0.09;
  vec3 light = uEdgeColor * (filament + dust + beam * 0.35) + uColor * (fringe + beam + veil);
  // Keep the edge legible even as the underlying artwork crosses white.
  float shadow = (1.0 - smoothstep(0.94, 1.16, radius))
    * (0.56 - 0.04 * panels + 0.18 * smoothstep(0.58, 0.82, radius));
  return vec4(light, shadow) * mask * (1.0 - 0.85 * retreat);
}

// Use the featured shader's own moving color boundaries as the contours
// of a luminous surface. The pattern freezes with the underlying artwork.
vec3 plasma(vec3 rgb, float excitation) {
  float peak = max(max(rgb.r, rgb.g), rgb.b);
  float chroma = peak - min(min(rgb.r, rgb.g), rgb.b);
  float luma = dot(rgb, vec3(0.24, 0.52, 0.24));
  float depth = dot(rgb, vec3(-0.44, 0.92, 0.52));
  float phase = depth * 10.0 + (rgb.b - rgb.g) * 4.0;
  float fold = 0.5 + 0.5 * cos(phase);
  float arc = halo(1.0 - fold, 0.026) + 0.32 * halo(1.0 - fold, 0.18);
  float filaments = arc * smoothstep(0.20, 0.64, chroma);
  float power = 0.64 * luma + 0.36 * peak;

  vec3 ocean = vec3(0.006, 0.064, 0.058);
  vec3 gas = mix(vec3(0.015, 0.35, 0.46), uColor, smoothstep(-0.08, 1.14, depth));
  vec3 light = gas * power * (0.42 + fold * 0.54);
  light += uColor * 0.28 * smoothstep(0.045, 0.32, power) * (1.0 - smoothstep(0.32, 0.66, power));
  light += uEdgeColor * (0.42 * pow(power, 5.0) + 0.5 * filaments * power);
  light += uColor * (0.50 * filaments + 0.18 * fold) * power * (1.0 + excitation);

  return min(ocean + light, vec3(1.0));
}

void main(){
  vec2 frag = vUv * uResolution;
  float minAxis = min(uResolution.x, uResolution.y);
  vec2 pageFrag = vec2(frag.x, frag.y - uScroll);
  vec2 st = pageFrag / minAxis;

  float dissolve = 0.0;
  float revealMask = 1.0;
  float dissolveEdge = 0.0;
  if (uReveal < 0.999) {
    dissolve = snoise(vec3(st * uDissolveScale, 3.7)) * 0.5 + 0.5;
    float revealGate = uReveal * (1.0 + uDissolveWidth * 2.0) - uDissolveWidth;
    revealMask = smoothstep(revealGate - uDissolveWidth, revealGate, 1.0 - dissolve);
    revealMask = 1.0 - revealMask;
    float edgeLow = smoothstep(revealGate - uDissolveWidth, revealGate - uDissolveWidth * 0.2, 1.0 - dissolve);
    float edgeHigh = smoothstep(revealGate - uDissolveWidth * 0.15, revealGate, 1.0 - dissolve);
    dissolveEdge = edgeLow * (1.0 - edgeHigh) * step(0.001, uReveal);
  }

  // Wavefronts are anchored to the point on the page that was pressed.
  float ringContrib = 0.0;
  float crest = 0.0;
  float impactBoost = 0.0;
  vec2 pushVec = vec2(0.0);
  float sigma = uRippleWidth * mix(0.6, 1.0, uRippleBlend);
  for (int i = 0; i < 10; i++) {
    float ht = uHitTime[i];
    float elapsed = uTime - ht;
    float isActive = step(0.0, ht) * step(0.0, elapsed) * step(elapsed, uRippleDuration);
    if (isActive < 0.5) continue;
    vec2 toHit = (pageFrag - uHitPos[i]) / minAxis;
    float dist = length(toHit);
    float ringR = elapsed * uRippleSpeed + 0.066 * (1.0 - exp(-elapsed * 12.0));
    float band = (dist - ringR) / sigma;
    float fade = uHitStrength[i] * (1.0 - smoothstep(0.0, uRippleDuration, elapsed));
    fade *= 1.0 - smoothstep(0.68, 1.0, ringR / uRippleMaxRadius);
    float wave = exp(-band * band * 0.62);
    float echoBand = band + 1.72;
    float echo = exp(-echoBand * echoBand * 1.6);
    crest += (halo(band, 0.07) + 0.32 * halo(band + 1.6, 0.045)) * fade;
    ringContrib += (wave + 0.42 * echo) * fade;
    impactBoost += (1.0 - smoothstep(0.0, uImpactRadius, dist)) * fade
      * (1.0 - smoothstep(0.0, uRippleDuration * 0.32, elapsed));
    vec2 dir = toHit / max(dist, 0.0001);
    pushVec += dir * (wave - 0.56 * echo) * fade * smoothstep(0.0, sigma * 1.6, dist);
  }
  ringContrib = min(ringContrib, 1.5);
  impactBoost = min(impactBoost, 1.0);
  // Overlapping waves should never drag controls far off their targets.
  pushVec *= inversesqrt(1.0 + 0.35 * dot(pushVec, pushVec));

  // The center of the lens stays under the pointer so small controls
  // still line up. Pressure displaces both the page and the cell walls.
  vec2 radial = frag - uMouse;
  float mouseD = length(radial);
  float r = mouseD / uHoverRadius;
  float lens = uPresence * (1.0 - uHideOnHover) * exp(-r * r * 1.7);
  float collar = r - (0.62 - 0.21 * uPressure + 0.014 * sin(2.8 * uTime));
  vec2 pull = radial * lens * (0.04 + 0.33 * uPressure);
  vec2 displacement = pushVec * uRefraction * uDpr - pull;
  vec2 fieldSt = st - displacement / minAxis;
  vec4 info = cellInfo(fieldSt * uCellScale);
  float lineDist = info.x;
  float halfSize = info.y;
  vec2 cellId = info.zw;
  float aa = 0.6 * uCellScale / minAxis;
  float border = halfSize - lineDist;
  float line = 1.0 - smoothstep(uLineWidth * 0.48 - aa, uLineWidth * 0.48 + aa, border);
  float flash = cellFlash(cellId);

  float flowNoise = 0.0;
  vec2 hazeVec = vec2(0.0);
  if (uFlowIntensity > 0.001 || uHaze > 0.001) {
    float t = uTime * uFlowSpeed;
    float fn1 = snoise(vec3(st * uFlowScale, t * 0.5));
    flowNoise = fn1 * 0.4 + 0.5;
    if (uHaze > 0.001) {
      float fn2 = snoise(vec3(st * uFlowScale * 2.1 + 7.3, -t * 0.35));
      hazeVec = vec2(fn1, fn2) * uHaze;
    }
  }

  vec2 bp = min(frag, uResolution - frag) / minAxis;
  float rr = max(uEdgeFalloff, 0.02);
  float hmix = clamp(0.5 + 0.5 * (bp.y - bp.x) / rr, 0.0, 1.0);
  float edgeDist = mix(bp.y, bp.x, hmix) - rr * hmix * (1.0 - hmix);
  float fresnel = pow(1.0 - smoothstep(0.0, uEdgeFalloff, edgeDist), 1.6) * uEdgeGlow;

  vec2 mouseSt = (pageFrag - radial) / minAxis;
  float hover = lens * uHoverGlow;
  vec2 hoverCell = cellInfo(mouseSt * uCellScale).zw;
  float sameCell = 1.0 - step(0.5, distance(hoverCell, cellId));
  float charge = sameCell * uHoverCharge * uPresence * (1.0 - uHideOnHover);

  float revealHover = (uGridRevealMode == 1.0 || uGridRevealMode == 3.0) ? 1.0 : 0.0;
  float revealClick = (uGridRevealMode == 2.0 || uGridRevealMode == 3.0) ? 1.0 : 0.0;
  float allowHover = max(revealHover, uGridRevealMode == 0.0 ? 1.0 : 0.0);
  charge *= allowHover;
  float hoverMask = 1.0 - smoothstep(uGridRevealRadius * (1.0 - uGridFade), uGridRevealRadius, mouseD);
  hoverMask *= uPresence * (1.0 - uHideOnHover);
  float gridBoost = (revealHover * hoverMask + revealClick * impactBoost) * uGridRevealStrength;

  float seed = hash21(cellId);
  float interference = 0.5 + 0.5 * cos(11.0 * st.x + 7.0 * st.y + flowNoise * 8.0 - uTime * 0.8);
  float field = uGridOpacity * (0.14 + interference * 0.7 + fresnel * 6.0);
  float gridEnergy = line * (field + gridBoost + charge + flash + ringContrib * uRippleIntensity * 4.0);
  float glint = smoothstep(0.94, 1.0, interference) * 0.36;
  float energy = gridEnergy * (0.35 + fresnel * 0.4)
    + fresnel * (0.23 + 0.64 * flowNoise)
    + flash * 0.5
    + flowNoise * uFlowIntensity * (0.055 + fresnel * 0.4 + line * glint)
    + hover * (0.20 + line * (0.58 + uPressure) * allowHover)
    + (0.17 + seed * 0.26 + 0.3 * line) * ringContrib * uRippleIntensity;

  float orbit = halo(collar, 0.008) * (0.16 + 1.1 * uPressure) * uPresence;
  orbit += halo(collar + 0.067, 0.004) * uPressure * 0.42;
  float light = orbit + crest * uRippleIntensity * 1.35;

  float hide = 1.0 - uHideOnHover * (1.0 - smoothstep(uHoverRadius * 0.35, uHoverRadius * 1.4, mouseD));

  vec2 warp = (-displacement + hazeVec * 6.0) * revealMask * hide;
  vec2 cuv = vec2(vUv.x, 1.0 - vUv.y);
  vec2 texel = 1.0 / uResolution;
  vec2 baseUv = clamp(cuv + warp * texel * vec2(1.0, -1.0), 0.0, 1.0);
  vec4 content;
  if (uHasContent > 0.5) {
    content = texture(uContent, baseUv);
    float ab = uAberration * min(length(warp), 24.0) / 24.0;
    if (ab > 0.01) {
      vec2 abOff = normalize(warp + vec2(1e-5)) * ab * texel * 3.0;
      content.r = texture(uContent, clamp(baseUv + abOff, 0.0, 1.0)).r;
      content.b = texture(uContent, clamp(baseUv - abOff, 0.0, 1.0)).b;
    }
    if (uPageReact > 0.001) {
      float pageL = dot(content.rgb, vec3(0.2126, 0.7152, 0.0722));
      energy *= mix(1.0, 0.3 + pageL * 1.6, uPageReact * revealMask);
    }
  } else {
    content = vec4(0.0);
  }

  energy *= revealMask * hide;

  float dimEff = uDim * revealMask * (1.0 - hover * 0.5);
  vec3 col = content.rgb * (1.0 - dimEff);
  if (uTint > 0.001) {
    float value = max(max(col.r, col.g), col.b);
    float chroma = value - min(min(col.r, col.g), col.b);
    vec3 membrane = mix(vec3(0.01, 0.36, 0.45), uEdgeColor, value * value);
    float tint = uTint * smoothstep(0.15, 0.65, chroma) * revealMask;
    float nearTop = 1.0 - smoothstep(0.28, 0.75, 1.0 - pageFrag.y / uResolution.y);
    col = mix(col, membrane * value, tint * (0.38 + 0.62 * nearTop));
  }
  if (uArtwork.z > 0.0 && content.a < 1.0) {
    vec2 uv = (baseUv - uArtwork.xy) / uArtwork.zw;
    vec3 glow = plasma(texture(uHero, uv).rgb, ringContrib + lens * uPressure);
    col = mix(glow, col, content.a);
    content = vec4(col, 1.0);
  }

  vec3 fieldGlow = uColor * energy * uOpacity;
  vec3 dissolveGlow = uEdgeColor * dissolveEdge * uDissolveGlow * hide;

  float dark = 1.0 - uPageLum;
  float darkMix = clamp(dark * 1.4 - 0.2, 0.0, 1.0);
  float luminance = dot(content.rgb, vec3(0.2126, 0.7152, 0.0722));
  vec4 canopy = uShowAperture ? aperture(frag, flowNoise) * uOpacity : vec4(0.0);
  col *= 1.0 - canopy.a * revealMask * hide;
  vec3 radiance = canopy.rgb + uEdgeColor * light * uOpacity;
  vec3 rawAdd = (fieldGlow + radiance * revealMask * hide + dissolveGlow)
    * (1.0 - smoothstep(0.12, 0.88, luminance) * 0.68);
  vec3 additive = rawAdd / (1.0 + 0.45 * max(max(rawAdd.r, rawAdd.g), rawAdd.b));
  float aMax = max(max(additive.r, additive.g), additive.b);
  vec3 inked = col * exp(-(vec3(aMax) - additive) * 1.7) * (1.0 - 0.18 * min(aMax, 1.0));
  col = mix(inked, col + additive, darkMix);

  float alpha = max(content.a, clamp(energy * uOpacity + dissolveEdge, 0.0, 1.0));
  col = clamp(col, vec3(0.0), vec3(max(alpha, 0.001)));
  outColor = vec4(col, alpha);
  outEmission = vec4(rawAdd, 1.0);
}`;

const BRIGHT_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uScene;
uniform float uThreshold;
void main(){
  vec4 c = texture(uScene, vUv);
  float lum = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
  float gate = smoothstep(uThreshold, uThreshold + 0.25, lum);
  outColor = vec4(c.rgb * gate, 1.0);
}`;

const KAWASE_DOWN_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uScene;
uniform vec2 uTexel;
void main(){
  vec2 o = uTexel;
  vec4 sum = texture(uScene, vUv) * 4.0;
  sum += texture(uScene, vUv - o);
  sum += texture(uScene, vUv + o);
  sum += texture(uScene, vUv + vec2(o.x, -o.y));
  sum += texture(uScene, vUv - vec2(o.x, -o.y));
  outColor = sum * 0.125;
}`;

const KAWASE_UP_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uScene;
uniform sampler2D uBase;
uniform vec2 uTexel;
void main(){
  vec2 o = uTexel;
  vec4 sum = texture(uScene, vUv + vec2(-o.x * 2.0, 0.0));
  sum += texture(uScene, vUv + vec2(-o.x, o.y)) * 2.0;
  sum += texture(uScene, vUv + vec2(0.0, o.y * 2.0));
  sum += texture(uScene, vUv + vec2(o.x, o.y)) * 2.0;
  sum += texture(uScene, vUv + vec2(o.x * 2.0, 0.0));
  sum += texture(uScene, vUv + vec2(o.x, -o.y)) * 2.0;
  sum += texture(uScene, vUv + vec2(0.0, -o.y * 2.0));
  sum += texture(uScene, vUv + vec2(-o.x, -o.y)) * 2.0;
  outColor = mix(texture(uBase, vUv), sum / 12.0, 0.62);
}`;

const COMPOSITE_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uBloomStrength;
uniform float uGrain;
uniform float uTime;
uniform float uPageLum;
float grainNoise(vec2 p, float t){
  vec3 v = fract(vec3(p.xyx) * vec3(443.897, 441.423, 437.195) + t);
  v += dot(v, v.yzx + 19.19);
  return fract((v.x + v.y) * v.z) - 0.5;
}
void main(){
  vec4 scene = texture(uScene, vUv);
  vec3 bloom = texture(uBloom, vUv).rgb * uBloomStrength;
  float darkMix = clamp((1.0 - uPageLum) * 1.4 - 0.2, 0.0, 1.0);
  float bMax = max(max(bloom.r, bloom.g), bloom.b);
  vec3 inked = scene.rgb * exp(-(vec3(bMax) - bloom) * 1.1) * (1.0 - 0.1 * min(bMax, 1.0));
  vec3 col = mix(inked, scene.rgb + bloom, darkMix);
  float bloomLum = dot(bloom, vec3(0.2126, 0.7152, 0.0722));
  float alpha = clamp(scene.a + bloomLum, 0.0, 1.0);
  float g = grainNoise(gl_FragCoord.xy, fract(uTime) + 0.1);
  col += g * uGrain * (0.15 + alpha * 0.25);
  col = clamp(col, vec3(0.0), vec3(max(alpha, 0.001)));
  outColor = vec4(col, alpha);
}`;

export function supportsHtmlInCanvas(): boolean {
  if (typeof document === "undefined") return false;
  const probe = document.createElement("canvas") as PaintableCanvas;
  const ctx = probe.getContext("2d") as ElementImageContext | null;
  //only reflects when the api's really on, the method checks lie
  probe.setAttribute("content", "drawable");
  return Boolean(
    ctx &&
    typeof ctx.drawElementImage === "function" &&
    typeof probe.requestPaint === "function" &&
    probe.content === "drawable",
  );
}

const SHAPE_INDEX: Record<ForceFieldShape, number> = {
  hexagon: 0,
  triangle: 1,
  square: 2,
};

const REVEAL_INDEX: Record<ForceFieldGridReveal, number> = {
  always: 0,
  hover: 1,
  click: 2,
  both: 3,
};

export function createForceField(
  elements: ForceFieldElements,
  options: ForceFieldOptions = {},
): ForceFieldInstance | null {
  const config = { ...DEFAULTS, ...options };
  const { source, content, output } = elements;
  // ShaderPageEffect mounts a separate field for individual artworks.
  const showAperture = !window.location.pathname.startsWith("/shaders/");

  const gl = output.getContext("webgl2", {
    alpha: true,
    depth: false,
    stencil: false,
    antialias: false,
    premultipliedAlpha: true,
  });
  if (!gl || gl.isContextLost()) return null;

  const hdr = Boolean(
    gl.getExtension("EXT_color_buffer_float") ||
    gl.getExtension("EXT_color_buffer_half_float"),
  );

  const sourceCtx = source.getContext("2d") as ElementImageContext | null;
  const paintable = source as PaintableCanvas;
  const htmlInCanvas = Boolean(
    sourceCtx &&
    typeof sourceCtx.drawElementImage === "function" &&
    typeof paintable.requestPaint === "function",
  );

  let contentDirty = false;
  const artwork = new Float32Array(4);
  let background = "";
  const stopNested = htmlInCanvas ? watchNested(source, content) : () => {};
  let pageLum = 0;
  let wake = () => {};

  function readPageLum(): number {
    try {
      const probe = document.createElement("canvas");
      probe.width = probe.height = 1;
      const pctx = probe.getContext("2d", { willReadFrequently: true });
      if (!pctx) return 0;
      let el: Element | null = content;
      while (el instanceof Element) {
        const bgColor = getComputedStyle(el).backgroundColor;
        if (bgColor && bgColor !== "transparent") {
          pctx.clearRect(0, 0, 1, 1);
          pctx.fillStyle = bgColor;
          pctx.fillRect(0, 0, 1, 1);
          const d = pctx.getImageData(0, 0, 1, 1).data;
          if (d[3] > 128) {
            return (0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2]) / 255;
          }
        }
        el = el.parentElement;
      }
    } catch {}
    return 0;
  }

  if (htmlInCanvas) {
    paintable.onpaint = () => {
      try {
        artwork[2] = 0;
        const hero = content.querySelector<HTMLCanvasElement>(".intro .artwork canvas");
        if (!hero || !captureHero(hero)) paintCapture(sourceCtx!, source, content);
        contentDirty = true;
        wake();
      } catch {}
    };
  }

  function compile(type: number, text: string): WebGLShader {
    const shader = gl!.createShader(type)!;
    gl!.shaderSource(shader, text);
    gl!.compileShader(shader);
    if (!gl!.getShaderParameter(shader, gl!.COMPILE_STATUS)) {
      console.error("ForceField shader error:", gl!.getShaderInfoLog(shader));
    }
    return shader;
  }

  function link(frag: string): {
    program: WebGLProgram;
    uniforms: Record<string, WebGLUniformLocation>;
    shaders: WebGLShader[];
  } {
    const vs = compile(gl!.VERTEX_SHADER, VERT);
    const fs = compile(gl!.FRAGMENT_SHADER, frag);
    const program = gl!.createProgram()!;
    gl!.attachShader(program, vs);
    gl!.attachShader(program, fs);
    gl!.linkProgram(program);
    const uniforms: Record<string, WebGLUniformLocation> = {};
    const count = gl!.getProgramParameter(program, gl!.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const info = gl!.getActiveUniform(program, i)!;
      const name = info.name.replace(/\[0\]$/, "");
      uniforms[name] = gl!.getUniformLocation(program, info.name)!;
    }
    return { program, uniforms, shaders: [vs, fs] };
  }

  const fieldPass = link(FIELD_FRAG);
  const brightPass = link(BRIGHT_FRAG);
  const downPass = link(KAWASE_DOWN_FRAG);
  const upPass = link(KAWASE_UP_FRAG);
  const compositePass = link(COMPOSITE_FRAG);

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  function makeTexture(): WebGLTexture {
    const texture = gl!.createTexture()!;
    gl!.bindTexture(gl!.TEXTURE_2D, texture);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
    return texture;
  }

  const heroTexture = makeTexture();
  const contentTexture = makeTexture();
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array([0, 0, 0, 0]),
  );

  interface Target {
    texture: WebGLTexture;
    emissionTexture: WebGLTexture | null;
    framebuffer: WebGLFramebuffer;
    width: number;
    height: number;
    float: boolean;
  }

  function allocPixels(width: number, height: number, float: boolean) {
    if (float && hdr) {
      gl!.texImage2D(
        gl!.TEXTURE_2D,
        0,
        gl!.RGBA16F,
        width,
        height,
        0,
        gl!.RGBA,
        gl!.HALF_FLOAT,
        null,
      );
    } else {
      gl!.texImage2D(
        gl!.TEXTURE_2D,
        0,
        gl!.RGBA,
        width,
        height,
        0,
        gl!.RGBA,
        gl!.UNSIGNED_BYTE,
        null,
      );
    }
  }

  function makeTarget(
    width: number,
    height: number,
    emission = false,
    float = false,
  ): Target {
    const texture = makeTexture();
    allocPixels(width, height, float);
    let emissionTexture: WebGLTexture | null = null;
    if (emission) {
      emissionTexture = makeTexture();
      allocPixels(width, height, true);
    }
    const framebuffer = gl!.createFramebuffer()!;
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, framebuffer);
    gl!.framebufferTexture2D(
      gl!.FRAMEBUFFER,
      gl!.COLOR_ATTACHMENT0,
      gl!.TEXTURE_2D,
      texture,
      0,
    );
    if (emissionTexture) {
      gl!.framebufferTexture2D(
        gl!.FRAMEBUFFER,
        gl!.COLOR_ATTACHMENT1,
        gl!.TEXTURE_2D,
        emissionTexture,
        0,
      );
      gl!.drawBuffers([gl!.COLOR_ATTACHMENT0, gl!.COLOR_ATTACHMENT1]);
    }
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
    return { texture, emissionTexture, framebuffer, width, height, float };
  }

  function resizeTarget(target: Target, width: number, height: number) {
    if (target.width === width && target.height === height) return;
    target.width = width;
    target.height = height;
    gl!.bindTexture(gl!.TEXTURE_2D, target.texture);
    allocPixels(width, height, target.float);
    if (target.emissionTexture) {
      gl!.bindTexture(gl!.TEXTURE_2D, target.emissionTexture);
      allocPixels(width, height, true);
    }
  }

  const MIPS = output.clientWidth < 768 ? 2 : 4;
  const sceneTarget = makeTarget(2, 2, true);
  const brightTarget = makeTarget(2, 2, false, true);
  const downTargets: Target[] = [];
  const upTargets: Target[] = [];
  for (let i = 0; i < MIPS; i++) {
    downTargets.push(makeTarget(2, 2, false, true));
    upTargets.push(makeTarget(2, 2, false, true));
  }

  const hitPos = new Float32Array(MAX_HITS * 2);
  const hitTime = new Float32Array(MAX_HITS).fill(-999);
  const hitStrength = new Float32Array(MAX_HITS);
  let hitIndex = 0;
  let mouseX = -9999;
  let mouseY = -9999;
  let inside = false;
  let pressing: number | null = null;
  let pressure = 0;
  let presence = 0;
  let bar = 0;

  let dpr = 1;

  function syncCanvasSize() {
    dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    bar = parseFloat(getComputedStyle(content).getPropertyValue("--bar")) || 0;
    pageLum = readPageLum();
    background = getComputedStyle(source.parentElement!).backgroundColor;
    const width = Math.max(1, Math.round(output.clientWidth * dpr));
    const height = Math.max(1, Math.round(output.clientHeight * dpr));
    if (output.width !== width || output.height !== height) {
      output.width = width;
      output.height = height;
    }
    resizeTarget(sceneTarget, width, height);
    let bw = Math.max(1, width >> 1);
    let bh = Math.max(1, height >> 1);
    resizeTarget(brightTarget, bw, bh);
    for (let i = 0; i < MIPS; i++) {
      bw = Math.max(1, bw >> 1);
      bh = Math.max(1, bh >> 1);
      resizeTarget(downTargets[i], bw, bh);
    }
    for (let i = MIPS - 1; i >= 0; i--) {
      const up =
        i === 0
          ? { width: brightTarget.width, height: brightTarget.height }
          : downTargets[i - 1];
      resizeTarget(upTargets[i], up.width, up.height);
    }
    if (htmlInCanvas) {
      if (source.width !== width || source.height !== height) {
        source.width = width;
        source.height = height;
      }
      paintable.requestPaint!();
    }
  }

  syncCanvasSize();

  // Keep the homepage player behind the captured DOM. Its CSS fade, type,
  // and controls remain in the foreground, including during refraction.
  function captureHero(hero: HTMLCanvasElement) {
    const rect = hero.getBoundingClientRect();
    const box = source.getBoundingClientRect();
    if (!rect.width || !rect.height || rect.bottom <= box.top || rect.top >= box.bottom) return false;
    artwork[0] = (rect.left - box.left) / box.width;
    artwork[1] = (rect.top - box.top) / box.height;
    artwork[2] = rect.width / box.width;
    artwork[3] = rect.height / box.height;

    const ctx = sourceCtx!;
    ctx.reset();
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, source.width, source.height);
    ctx.clearRect(
      artwork[0] * source.width,
      artwork[1] * source.height,
      artwork[2] * source.width,
      artwork[3] * source.height,
    );
    ctx.drawElementImage!(content, 0, 0);
    paintable.updateElementGeometry?.(content);
    bindTargetTexture(2, heroTexture);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, hero);
    return true;
  }

  function uploadContent() {
    if (!htmlInCanvas || !contentDirty) return;
    contentDirty = false;
    gl!.bindTexture(gl!.TEXTURE_2D, contentTexture);
    gl!.texImage2D(
      gl!.TEXTURE_2D,
      0,
      gl!.RGBA,
      gl!.RGBA,
      gl!.UNSIGNED_BYTE,
      source,
    );
    sourceCtx!.clearRect(0, 0, source.width, source.height);
  }

  function drawQuad() {
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
  }

  function bindTargetTexture(unit: number, texture: WebGLTexture) {
    gl!.activeTexture(gl!.TEXTURE0 + unit);
    gl!.bindTexture(gl!.TEXTURE_2D, texture);
  }

  const clamp = (value: number, min: number, max: number) =>
    Math.min(Math.max(value, min), max);

  let time = 0;

  function render() {
    uploadContent();
    const width = output.width;
    const height = output.height;

    gl!.bindFramebuffer(gl!.FRAMEBUFFER, sceneTarget.framebuffer);
    gl!.viewport(0, 0, width, height);
    gl!.useProgram(fieldPass.program);
    const fu = fieldPass.uniforms;
    bindTargetTexture(0, contentTexture);
    gl!.uniform1i(fu.uContent, 0);
    bindTargetTexture(2, artwork[2] > 0 ? heroTexture : contentTexture);
    gl!.uniform1i(fu.uHero, 2);
    gl!.uniform2f(fu.uResolution, width, height);
    gl!.uniform1f(fu.uTime, time);
    gl!.uniform1f(fu.uShape, SHAPE_INDEX[config.shape] ?? 0);
    gl!.uniform3f(fu.uColor, config.color[0], config.color[1], config.color[2]);
    gl!.uniform3f(
      fu.uEdgeColor,
      config.edgeColor[0],
      config.edgeColor[1],
      config.edgeColor[2],
    );
    gl!.uniform1f(fu.uOpacity, clamp(config.opacity, 0, 1));
    gl!.uniform1f(fu.uCellScale, clamp(config.cellScale, 4, 80));
    gl!.uniform1f(fu.uLineWidth, clamp(config.lineWidth, 0.005, 0.2));
    gl!.uniform1f(fu.uGridOpacity, clamp(config.gridOpacity, 0, 1));
    gl!.uniform1f(fu.uGridRevealMode, REVEAL_INDEX[config.gridReveal] ?? 2);
    gl!.uniform1f(
      fu.uGridRevealStrength,
      clamp(config.gridRevealStrength, 0, 3),
    );
    gl!.uniform1f(
      fu.uGridRevealRadius,
      clamp(config.gridRevealRadius, 60, 800) * dpr,
    );
    gl!.uniform1f(fu.uGridFade, clamp(config.gridFade, 0.02, 1));
    gl!.uniform1f(fu.uFlashSpeed, clamp(config.flashSpeed, 0, 4));
    gl!.uniform1f(fu.uFlashIntensity, clamp(config.flashIntensity, 0, 1));
    gl!.uniform1f(fu.uFlowScale, clamp(config.flowScale, 0.5, 12));
    gl!.uniform1f(fu.uFlowSpeed, clamp(config.flowSpeed, 0, 4));
    gl!.uniform1f(fu.uFlowIntensity, clamp(config.flowIntensity, 0, 4));
    gl!.uniform1f(fu.uEdgeGlow, clamp(config.edgeGlow, 0, 4));
    gl!.uniform1f(fu.uEdgeFalloff, clamp(config.edgeFalloff, 0.02, 0.6));
    gl!.uniform1f(fu.uReveal, clamp(config.reveal, 0, 1));
    gl!.uniform1f(fu.uDissolveScale, clamp(config.dissolveScale, 0.5, 12));
    gl!.uniform1f(fu.uDissolveWidth, clamp(config.dissolveWidth, 0.005, 0.2));
    gl!.uniform1f(fu.uDissolveGlow, clamp(config.dissolveGlow, 0, 12));
    gl!.uniform2fv(fu.uHitPos, hitPos);
    gl!.uniform1fv(fu.uHitTime, hitTime);
    gl!.uniform1fv(fu.uHitStrength, hitStrength);
    gl!.uniform1f(fu.uRippleSpeed, clamp(config.rippleSpeed, 0.1, 4));
    gl!.uniform1f(fu.uRippleWidth, clamp(config.rippleWidth, 0.01, 0.4));
    gl!.uniform1f(fu.uRippleBlend, clamp(config.rippleBlend, 0, 1));
    gl!.uniform1f(fu.uRippleDuration, clamp(config.rippleDuration, 0.3, 5));
    gl!.uniform1f(fu.uRippleIntensity, clamp(config.rippleIntensity, 0, 8));
    gl!.uniform1f(fu.uRippleMaxRadius, clamp(config.rippleMaxRadius, 0.1, 2));
    gl!.uniform1f(fu.uImpactRadius, clamp(config.impactRadius, 0, 0.5));
    gl!.uniform1f(fu.uRefraction, clamp(config.refraction, 0, 60));
    gl!.uniform1f(fu.uAberration, clamp(config.aberration, 0, 8));
    gl!.uniform1f(fu.uHaze, clamp(config.haze, 0, 2));
    gl!.uniform1f(fu.uPageReact, clamp(config.pageReact, 0, 1));
    gl!.uniform1f(fu.uTint, clamp(config.tint, 0, 1));
    gl!.uniform2f(fu.uMouse, mouseX * dpr, height - mouseY * dpr);
    gl!.uniform1f(fu.uDpr, dpr);
    gl!.uniform1f(fu.uBar, bar * dpr);
    gl!.uniform1i(fu.uShowAperture, showAperture ? 1 : 0);
    gl!.uniform4fv(fu.uArtwork, artwork);
    gl!.uniform1f(fu.uPresence, presence);
    gl!.uniform1f(fu.uPressure, pressure);
    gl!.uniform1f(fu.uHoverGlow, clamp(config.hoverGlow, 0, 3));
    gl!.uniform1f(fu.uHoverRadius, clamp(config.hoverRadius, 40, 600) * dpr);
    gl!.uniform1f(fu.uHoverCharge, clamp(config.hoverCharge, 0, 2));
    gl!.uniform1f(fu.uHideOnHover, config.hideOnHover ? 1 : 0);
    gl!.uniform1f(fu.uScroll, content.scrollTop * dpr);
    gl!.uniform1f(fu.uDim, clamp(config.dim, 0, 1));
    gl!.uniform1f(fu.uHasContent, htmlInCanvas ? 1 : 0);
    gl!.uniform1f(fu.uPageLum, pageLum);
    drawQuad();

    const bloomOn = config.bloom > 0.001;
    if (bloomOn) {
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, brightTarget.framebuffer);
      gl!.viewport(0, 0, brightTarget.width, brightTarget.height);
      gl!.useProgram(brightPass.program);
      bindTargetTexture(0, sceneTarget.emissionTexture!);
      gl!.uniform1i(brightPass.uniforms.uScene, 0);
      gl!.uniform1f(
        brightPass.uniforms.uThreshold,
        clamp(config.bloomThreshold, 0, 1),
      );
      drawQuad();

      let src: Target = brightTarget;
      for (let i = 0; i < MIPS; i++) {
        gl!.bindFramebuffer(gl!.FRAMEBUFFER, downTargets[i].framebuffer);
        gl!.viewport(0, 0, downTargets[i].width, downTargets[i].height);
        gl!.useProgram(downPass.program);
        bindTargetTexture(0, src.texture);
        gl!.uniform1i(downPass.uniforms.uScene, 0);
        gl!.uniform2f(
          downPass.uniforms.uTexel,
          0.5 / src.width,
          0.5 / src.height,
        );
        drawQuad();
        src = downTargets[i];
      }
      for (let i = MIPS - 1; i >= 0; i--) {
        const base = i === 0 ? brightTarget : downTargets[i - 1];
        gl!.bindFramebuffer(gl!.FRAMEBUFFER, upTargets[i].framebuffer);
        gl!.viewport(0, 0, upTargets[i].width, upTargets[i].height);
        gl!.useProgram(upPass.program);
        bindTargetTexture(0, src.texture);
        gl!.uniform1i(upPass.uniforms.uScene, 0);
        bindTargetTexture(1, base.texture);
        gl!.uniform1i(upPass.uniforms.uBase, 1);
        gl!.uniform2f(upPass.uniforms.uTexel, 1 / src.width, 1 / src.height);
        drawQuad();
        src = upTargets[i];
      }
    }

    gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
    gl!.viewport(0, 0, width, height);
    gl!.useProgram(compositePass.program);
    bindTargetTexture(0, sceneTarget.texture);
    gl!.uniform1i(compositePass.uniforms.uScene, 0);
    bindTargetTexture(1, bloomOn ? upTargets[0].texture : sceneTarget.texture);
    gl!.uniform1i(compositePass.uniforms.uBloom, 1);
    gl!.uniform1f(
      compositePass.uniforms.uBloomStrength,
      bloomOn ? clamp(config.bloom, 0, 3) : 0,
    );
    gl!.uniform1f(compositePass.uniforms.uGrain, clamp(config.grain, 0, 1));
    gl!.uniform1f(compositePass.uniforms.uTime, time);
    gl!.uniform1f(compositePass.uniforms.uPageLum, pageLum);
    drawQuad();
  }

  let raf = 0;
  let lastTime = performance.now();
  let lastDraw = 0;
  let lastInput = 0;
  let destroyed = false;
  let running = false;
  let visible = true;

  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reducedMotion = motionQuery.matches;

  function frame(now: number) {
    if (destroyed) return;
    if (!visible) {
      running = false;
      return;
    }
    const delta = Math.min(Math.max(0, now - lastTime) / 1000, 0.1);
    lastTime = now;
    if (!reducedMotion) {
      time += delta;
      const held = pressing !== null;
      // Let the lens settle when the pointer rests over text.
      const engaged = inside && (held || now - lastInput < 1400);
      pressure += (Number(held) - pressure) * (1 - Math.exp(-delta * (held ? 5 : 15)));
      presence += (Number(engaged) - presence) * (1 - Math.exp(-delta * (engaged ? 12 : 4)));
    }
    let ripplesLive = false;
    for (let i = 0; i < MAX_HITS; i++) {
      if (
        hitTime[i] > -900 &&
        time - hitTime[i] < config.rippleDuration + 0.3
      ) {
        ripplesLive = true;
        break;
      }
    }
    const active =
      ripplesLive || now - lastInput < 500 || reducedMotion || contentDirty;
    if (active || now - lastDraw >= 31) {
      render();
      lastDraw = now;
    }
    if (reducedMotion && !contentDirty) {
      running = false;
      return;
    }
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (destroyed || running || !visible) return;
    running = true;
    lastTime = performance.now();
    raf = requestAnimationFrame(frame);
  }

  wake = start;
  start();

  function spawnHit(x: number, y: number, strength = 1) {
    if (reducedMotion) return;
    const idx = hitIndex % MAX_HITS;
    hitIndex++;
    hitPos[idx * 2] = x * dpr;
    hitPos[idx * 2 + 1] = output.height - y * dpr - content.scrollTop * dpr;
    hitTime[idx] = time;
    hitStrength[idx] = strength;
    lastInput = performance.now();
    start();
  }

  // A single pulse as the field comes online, then let it settle.
  if (showAperture && config.clickRipples) {
    spawnHit(output.clientWidth * 0.72, bar + 20, 0.55);
  }

  function onPointerMove(event: PointerEvent) {
    if (!event.isPrimary || reducedMotion) return;
    const rect = output.getBoundingClientRect();
    mouseX = event.clientX - rect.left;
    mouseY = event.clientY - rect.top;
    inside = true;
    lastInput = performance.now();
    start();
  }

  function onPointerDown(event: PointerEvent) {
    if (!config.clickRipples || reducedMotion || event.button !== 0 || !event.isPrimary) return;
    pressing = event.pointerId;
    onPointerMove(event);
  }

  function onPointerUp(event: PointerEvent) {
    if (pressing !== event.pointerId) return;
    pressing = null;
    onPointerMove(event);
    spawnHit(mouseX, mouseY, 0.88 + pressure * 0.52);
    config.onHit?.(mouseX, mouseY);
    if (event.pointerType === "touch") inside = false;
  }

  function onPointerLeave() {
    pressing = null;
    inside = false;
  }

  content.addEventListener("pointerdown", onPointerDown, { passive: true });
  content.addEventListener("pointermove", onPointerMove, { passive: true });
  content.addEventListener("pointerup", onPointerUp, { passive: true });
  content.addEventListener("pointercancel", onPointerLeave);
  content.addEventListener("pointerleave", onPointerLeave);
  window.addEventListener("blur", onPointerLeave);

  function onMotionChange() {
    reducedMotion = motionQuery.matches;
    onPointerLeave();
    hitTime.fill(-999);
    pressure = presence = 0;
    start();
  }
  motionQuery.addEventListener("change", onMotionChange);
  function onScroll() {
    lastInput = performance.now();
    //scrolling isn't a change as far as paint's concerned
    if (htmlInCanvas) paintable.requestPaint!();
    start();
  }
  content.addEventListener("scroll", onScroll, { passive: true });

  const observer = new ResizeObserver(() => {
    syncCanvasSize();
    start();
  });
  observer.observe(output);
  observer.observe(content);

  const intersection = new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1]?.isIntersecting ?? true;
    if (visible) start();
  });
  intersection.observe(output);

  return {
    setOptions(next) {
      let changed = false;
      for (const [key, value] of Object.entries(next)) {
        if (typeof value === "function") continue;
        const prev = config[key as keyof typeof config];
        if (Array.isArray(value) && Array.isArray(prev)) {
          if (
            value.length !== prev.length ||
            value.some((item, i) => item !== prev[i])
          ) {
            changed = true;
            break;
          }
        } else if (prev !== value) {
          changed = true;
          break;
        }
      }
      Object.assign(config, next);
      if (!changed) return;
      syncCanvasSize();
      start();
    },
    impact(x, y) {
      spawnHit(x, y);
    },
    resize() {
      syncCanvasSize();
      start();
    },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      intersection.disconnect();
      motionQuery.removeEventListener("change", onMotionChange);
      content.removeEventListener("scroll", onScroll);
      content.removeEventListener("pointerdown", onPointerDown);
      content.removeEventListener("pointermove", onPointerMove);
      content.removeEventListener("pointerup", onPointerUp);
      content.removeEventListener("pointercancel", onPointerLeave);
      content.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("blur", onPointerLeave);
      gl!.deleteTexture(contentTexture);
      gl!.deleteTexture(heroTexture);
      gl!.deleteTexture(sceneTarget.texture);
      if (sceneTarget.emissionTexture)
        gl!.deleteTexture(sceneTarget.emissionTexture);
      gl!.deleteFramebuffer(sceneTarget.framebuffer);
      gl!.deleteTexture(brightTarget.texture);
      gl!.deleteFramebuffer(brightTarget.framebuffer);
      for (const target of [...downTargets, ...upTargets]) {
        gl!.deleteTexture(target.texture);
        gl!.deleteFramebuffer(target.framebuffer);
      }
      for (const pass of [
        fieldPass,
        brightPass,
        downPass,
        upPass,
        compositePass,
      ]) {
        gl!.deleteProgram(pass.program);
        for (const shader of pass.shaders) gl!.deleteShader(shader);
      }
      gl!.deleteBuffer(quad);
      if (htmlInCanvas) paintable.onpaint = null;
      stopNested();
    },
  };
}

export interface ForceFieldProps extends ForceFieldOptions {
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

const emptySubscribe = () => () => {};

export function ForceField({
  children,
  className,
  style,
  ...options
}: ForceFieldProps) {
  const sourceRef = useRef<HTMLCanvasElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const outputRef = useRef<HTMLCanvasElement>(null);
  const instanceRef = useRef<ForceFieldInstance | null>(null);
  const [initialOptions] = useState(options);
  const [failed, setFailed] = useState(false);

  const supported = useSyncExternalStore(
    emptySubscribe,
    supportsHtmlInCanvas,
    () => false,
  );
  const native = supported && !failed;

  useEffect(() => {
    const source = sourceRef.current;
    const content = contentRef.current;
    const output = outputRef.current;
    if (!source || !content || !output) return;
    instanceRef.current = createForceField(
      { source, content, output },
      initialOptions,
    );
    if (native && !instanceRef.current) setFailed(true);
    return () => {
      instanceRef.current?.destroy();
      instanceRef.current = null;
    };
  }, [initialOptions, native]);

  useEffect(() => {
    instanceRef.current?.setOptions(options);
  });

  return (
    <div className={className} style={{ position: "relative", ...style }}>
      <canvas
        ref={sourceRef}
        //157 spelling
        content="drawable"
        suppressHydrationWarning
        style={
          native
            ? { position: "absolute", inset: 0, width: "100%", height: "100%" }
            : { display: "none" }
        }
      >
        {native ? (
          <div
            ref={contentRef}
            // @ts-expect-error html-in-canvas paint root
            drawable=""
            data-canvasui-content=""
            style={{
              position: "relative",
              width: "100%",
              height: "100%",
              overflow: "auto",
            }}
          >
            {children}
          </div>
        ) : null}
      </canvas>
      {!native ? (
        <div
          ref={contentRef}
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            overflow: "auto",
          }}
        >
          {children}
        </div>
      ) : null}
      <canvas
        ref={outputRef}
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          pointerEvents: "none",
        }}
      />
    </div>
  );
}


export default ForceField;
