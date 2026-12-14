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
import { FAR_SCALE, MATRIX_CELLS, MATRIX_COMPOSITE } from "./matrix-shaders";

export interface DecryptRevealOptions {
  /** Radius of the clear area in CSS pixels. */
  radius?: number;
  /** Foreground character height in CSS pixels. */
  cell?: number;
}

export interface DecryptRevealElements {
  /** Canvas with content="drawable" that hosts the HTML content. */
  source: HTMLCanvasElement;
  /** The element inside the source canvas that gets captured. */
  content: HTMLElement;
  /** Canvas the WebGL effect renders to. */
  output: HTMLCanvasElement;
}

export interface DecryptRevealInstance {
  /** Update effect options live. */
  setOptions: (options: DecryptRevealOptions) => void;
  /** Re-read canvas size. Call when the element is resized. */
  resize: () => void;
  /** Stop the loop and release all GPU resources. */
  destroy: () => void;
}

const DEFAULTS = { radius: 220, cell: 21 };
const ASPECT = 0.76;
const CHARSET = "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン0123456789+=<>";
const ATLAS_CELL = 64;
const ATLAS_PAD = 8;

type PaintableCanvas = HTMLCanvasElement & {
  onpaint?: (() => void) | null;
  requestPaint?: () => void;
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

export function supportsHtmlInCanvas(): boolean {
  if (typeof document === "undefined") return false;
  const probe = document.createElement("canvas") as PaintableCanvas;
  const ctx = probe.getContext("2d") as ElementImageContext | null;
  // Some browsers expose the methods without enabling drawable content.
  probe.setAttribute("content", "drawable");
  return Boolean(
    ctx &&
    typeof ctx.drawElementImage === "function" &&
    typeof probe.requestPaint === "function" &&
    probe.content === "drawable",
  );
}

export function createDecryptReveal(
  elements: DecryptRevealElements,
  options: DecryptRevealOptions = {},
): DecryptRevealInstance | null {
  const config = { ...DEFAULTS, ...options };
  const { source, content, output } = elements;

  const context = output.getContext("webgl2", {
    alpha: true,
    depth: false,
    stencil: false,
    antialias: false,
    premultipliedAlpha: false,
  });
  if (!context || context.isContextLost()) return null;
  const gl = context;

  const sourceCtx = source.getContext("2d") as ElementImageContext | null;
  const paintable = source as PaintableCanvas;
  if (!sourceCtx?.drawElementImage || !paintable.requestPaint) return null;

  function compile(type: number, text: string): WebGLShader {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error(
        "DecryptReveal shader error:",
        gl.getShaderInfoLog(shader),
      );
    }
    return shader;
  }

  function link(frag: string) {
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, frag);
    const program = gl.createProgram()!;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return null;
    }
    const uniforms: Record<string, WebGLUniformLocation> = {};
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const info = gl.getActiveUniform(program, i)!;
      uniforms[info.name] = gl.getUniformLocation(program, info.name)!;
    }
    return { program, uniforms };
  }

  const cellPass = link(MATRIX_CELLS);
  const mainPass = link(MATRIX_COMPOSITE);
  if (!cellPass || !mainPass) {
    if (cellPass) gl.deleteProgram(cellPass.program);
    if (mainPass) gl.deleteProgram(mainPass.program);
    return null;
  }

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  function makeTexture(filter: number) {
    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  }

  const contentTexture = makeTexture(gl.LINEAR);
  const cellTexture = makeTexture(gl.LINEAR);
  const cellFbo = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, cellFbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, cellTexture, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const atlasTexture = makeTexture(gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

  // Rasterize once at high resolution. The coarser mip levels double as
  // phosphor bloom without needing a full-screen blur pass.
  const glyphs = " " + CHARSET;
  const cellH = ATLAS_CELL;
  const cellW = Math.round(cellH * ASPECT);
  const padW = cellW + ATLAS_PAD * 2;
  const padH = cellH + ATLAS_PAD * 2;
  const cols = Math.ceil(Math.sqrt(glyphs.length));
  const rows = Math.ceil(glyphs.length / cols);
  const surface = document.createElement("canvas");
  surface.width = cols * padW;
  surface.height = rows * padH;
  const ctx = surface.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `600 ${Math.floor(cellH * 0.92)}px Consolas, 'Yu Gothic', monospace`;
  for (let g = 1; g < glyphs.length; g++) {
    ctx.fillText(
      glyphs[g],
      (g % cols) * padW + padW / 2,
      Math.floor(g / cols) * padH + padH / 2,
      cellW * 0.96,
    );
  }
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, surface);
  gl.generateMipmap(gl.TEXTURE_2D);

  let width = 0;
  let height = 0;
  let nearRows = 0;
  let cellCols = 0;
  let cellRows = 0;
  let contentMaxX = 1;

  function syncCanvasSize() {
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    width = Math.max(output.clientWidth, 1);
    height = Math.max(output.clientHeight, 1);
    contentMaxX = content.clientWidth / width;
    const w = Math.round(width * dpr);
    const h = Math.round(height * dpr);
    if (output.width !== w || output.height !== h) {
      source.width = output.width = w;
      source.height = output.height = h;
    }
    nearRows = Math.ceil(height / config.cell);
    const cols = Math.ceil(width / (config.cell * ASPECT * FAR_SCALE));
    const rows = nearRows + Math.ceil(height / (config.cell * FAR_SCALE));
    if (cols !== cellCols || rows !== cellRows) {
      cellCols = cols;
      cellRows = rows;
      gl.bindTexture(gl.TEXTURE_2D, cellTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    paintable.requestPaint!();
  }

  // Follow the artwork as it scrolls. The sticky player stays underneath
  // the source panel, so only encrypt the exposed portion of its picture.
  const art = new Float32Array([0, 0, 0, 1]);
  const reading = new Float32Array(4);
  const controls = new Float32Array(4);
  const code = new Float32Array(4);
  function measureArt() {
    const box = output.getBoundingClientRect();
    const measure = (selector: string, bounds: Float32Array) => {
      const r = content.querySelector(selector)?.getBoundingClientRect();
      if (!r) bounds.fill(-100);
      else bounds.set([r.left - box.left, r.top - box.top, r.right - box.left, r.bottom - box.top]);
    };
    measure(".intro-copy, .shader-caption > :first-child", reading);
    measure(".art-bar, .shader-actions", controls);
    measure("#shader-code", code);

    const area = content.querySelector(".artwork, .shader-stage");
    if (!area) {
      art.set([0, 0, 0, 1]);
      return;
    }
    const rect = area.getBoundingClientRect();
    const top = rect.top - box.top;
    const left = rect.left - box.left;
    const bottom = rect.bottom - box.top;
    if (area.classList.contains("shader-stage")) {
      const cut = content.querySelector("#source")?.getBoundingClientRect().top ?? rect.bottom;
      // Keep a full-strength mask at the bottom of a full-screen player.
      // As the panel rises the fade stops just inside its empty top padding.
      art.set([-2, top, Math.min(rect.bottom, cut) - box.top + 48, 1]);
    } else if (left > 10) {
      art.set([left, top - 76, bottom + 20, rect.width * 0.27]);
    } else {
      art.set([-2, top - 68, bottom + 26, 1]);
    }
  }

  const pointer = { x: 0, y: 0, tx: 0, ty: 0, strength: 0, until: 0 };
  const tap = { x: 0, y: 0, age: 2 };
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let time = 0;
  let contentDirty = false;
  let lastTime = 0;
  let raf = 0;
  let visible = true;
  let destroyed = false;

  function usePass(pass: NonNullable<ReturnType<typeof link>>) {
    gl.useProgram(pass.program);
    const u = pass.uniforms;
    gl.uniform2f(u.uRes, width, height);
    gl.uniform2f(u.uCell, config.cell * ASPECT, config.cell);
    gl.uniform1f(u.uNearRows, nearRows);
    gl.uniform1i(u.uContent, 0);
    return u;
  }

  const frame = (now: number) => {
    raf = 0;
    if (!visible || destroyed) return;
    const reduced = motion.matches;
    if (!reduced) start();
    // Limit the two-layer rain on phones while keeping controls responsive.
    if (!reduced && width < 768 && now - lastTime < 1000 / 32) return;
    const dt = Math.min(0.08, (now - lastTime) / 1000);
    lastTime = now;
    time += dt;
    tap.age += dt;
    const ease = 1 - Math.exp(-dt / 0.065);
    pointer.x += (pointer.tx - pointer.x) * ease;
    pointer.y += (pointer.ty - pointer.y) * ease;
    pointer.strength += ((now < pointer.until ? 1 : 0) - pointer.strength) * ease;

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, contentTexture);
    if (contentDirty) {
      contentDirty = false;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    }
    if (!reduced) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, cellFbo);
      gl.viewport(0, 0, cellCols, cellRows);
      const u = usePass(cellPass);
      gl.uniform4fv(u.uArt, art);
      gl.uniform4fv(u.uReading, reading);
      gl.uniform4fv(u.uControls, controls);
      gl.uniform4fv(u.uCode, code);
      gl.uniform4f(u.uPointer, pointer.x, pointer.y, config.radius, pointer.strength);
      gl.uniform3f(u.uTap, tap.x, tap.y, tap.age);
      gl.uniform1f(u.uTime, time);
      gl.uniform1f(u.uGlyphCount, CHARSET.length);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, output.width, output.height);
    const u = usePass(mainPass);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, cellTexture);
    gl.uniform1i(u.uCells, 1);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, atlasTexture);
    gl.uniform1i(u.uAtlas, 2);
    gl.uniform2f(u.uAtlasGrid, cols, rows);
    gl.uniform2f(u.uAtlasPad, ATLAS_PAD / padW, ATLAS_PAD / padH);
    gl.uniform1f(u.uMaxX, contentMaxX);
    gl.uniform1i(u.uCrisp, reduced ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  function start() {
    if (!destroyed && visible && !raf) raf = requestAnimationFrame(frame);
  }

  function onPointerMove(event: PointerEvent) {
    if (!event.isPrimary || motion.matches) return;
    const rect = output.getBoundingClientRect();
    pointer.tx = event.clientX - rect.left;
    pointer.ty = event.clientY - rect.top;
    if (pointer.strength < 0.01 || event.type === "pointerdown") {
      pointer.x = pointer.tx;
      pointer.y = pointer.ty;
    }
    pointer.until = Infinity;
    if (event.type === "pointerdown") {
      pointer.strength = 1;
      tap.x = pointer.x;
      tap.y = pointer.y;
      tap.age = 0;
    }
  }

  function onPointerEnd(event: PointerEvent) {
    if (!event.isPrimary) return;
    if (event.type === "pointercancel") {
      pointer.until = 0;
      tap.age = 2;
    } else if (event.pointerType === "touch") {
      // Touch generates a leave immediately after up, even on a quick tap.
      if (event.type === "pointerup") pointer.until = performance.now() + 460;
    } else if (event.type === "pointerleave") {
      pointer.until = 0;
    }
  }

  paintable.onpaint = () => {
    paintCapture(sourceCtx, source, content);
    if (!motion.matches) measureArt();
    contentDirty = true;
    start();
  };
  const stopNested = watchNested(source, content);
  const observer = new ResizeObserver(syncCanvasSize);
  observer.observe(output);
  observer.observe(content);
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) start();
  });
  intersection.observe(output);
  const listenTarget = output.parentElement ?? output;
  listenTarget.addEventListener("pointermove", onPointerMove);
  listenTarget.addEventListener("pointerdown", onPointerMove);
  listenTarget.addEventListener("pointerup", onPointerEnd);
  listenTarget.addEventListener("pointerleave", onPointerEnd);
  listenTarget.addEventListener("pointercancel", onPointerEnd);
  const requestCapture = () => paintable.requestPaint!();
  motion.addEventListener("change", requestCapture);
  content.addEventListener("scroll", requestCapture, { passive: true });
  syncCanvasSize();

  return {
    setOptions(next) {
      const previousCell = config.cell;
      Object.assign(config, next);
      if (config.cell !== previousCell) syncCanvasSize();
    },
    resize: syncCanvasSize,
    destroy() {
      destroyed = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      intersection.disconnect();
      motion.removeEventListener("change", requestCapture);
      listenTarget.removeEventListener("pointermove", onPointerMove);
      listenTarget.removeEventListener("pointerdown", onPointerMove);
      listenTarget.removeEventListener("pointerup", onPointerEnd);
      listenTarget.removeEventListener("pointerleave", onPointerEnd);
      listenTarget.removeEventListener("pointercancel", onPointerEnd);
      content.removeEventListener("scroll", requestCapture);
      gl.deleteTexture(contentTexture);
      gl.deleteTexture(cellTexture);
      gl.deleteTexture(atlasTexture);
      gl.deleteFramebuffer(cellFbo);
      gl.deleteProgram(cellPass.program);
      gl.deleteProgram(mainPass.program);
      gl.deleteBuffer(quad);
      paintable.onpaint = null;
      stopNested();
    },
  };
}

export interface DecryptRevealProps extends DecryptRevealOptions {
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

const emptySubscribe = () => () => {};

export function DecryptReveal({
  children,
  className,
  style,
  ...options
}: DecryptRevealProps) {
  const sourceRef = useRef<HTMLCanvasElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const outputRef = useRef<HTMLCanvasElement>(null);
  const instanceRef = useRef<DecryptRevealInstance | null>(null);
  const [initialOptions] = useState(options);
  const [failed, setFailed] = useState(false);

  const supported = useSyncExternalStore(
    emptySubscribe,
    supportsHtmlInCanvas,
    () => false,
  );
  const native = supported && !failed;

  useEffect(() => {
    if (!native) return;
    const source = sourceRef.current;
    const content = contentRef.current;
    const output = outputRef.current;
    if (!source || !content || !output) return;
    instanceRef.current = createDecryptReveal(
      { source, content, output },
      initialOptions,
    );
    const fail = () => setFailed(true);
    if (!instanceRef.current) fail();
    output.addEventListener("webglcontextlost", fail);
    return () => {
      output.removeEventListener("webglcontextlost", fail);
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
          display: native ? "block" : "none",
          pointerEvents: "none",
        }}
      />
    </div>
  );
}

export default DecryptReveal;
