// A low-resolution texture holds two stacked grids. Each texel describes one
// character. The foreground has larger, faster drops and the far layer drifts.
export const FAR_SCALE = 0.54;
const GRID = `
uniform vec2 uRes;
uniform vec2 uCell;
uniform float uNearRows;
const float FAR_SCALE = ${FAR_SCALE};
`;

export const MATRIX_CELLS = `#version 300 es
precision highp float;
out vec4 outColor;
uniform sampler2D uContent;
uniform vec4 uArt; // left, top, bottom, width of feather on the left
uniform vec4 uReading;
uniform vec4 uControls;
uniform vec4 uCode;
uniform vec4 uPointer; // x, y, radius, strength
uniform vec3 uTap; // x, y, age
uniform float uTime;
uniform float uGlyphCount;
${GRID}

float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float clearance(vec2 p, vec4 box) {
  vec2 outside = max(max(box.xy - p, p - box.zw), 0.);
  return smoothstep(5., 50., length(outside));
}

void main() {
  bool farLayer = gl_FragCoord.y >= uNearRows;
  vec2 cellSize = uCell * (farLayer ? FAR_SCALE : 1.0);
  vec2 id = floor(gl_FragCoord.xy) - vec2(0., farLayer ? uNearRows : 0.);
  vec2 p = (id + 0.5) * cellSize;
  if (p.x - cellSize.x * 0.5 > uRes.x) {
    outColor = vec4(0.);
    return;
  }

  // The live image lights the rain. Outside the art, sample the footprint of
  // each cell to soften the columns around text, controls and illustrations.
  float space = min(clearance(p, uReading), clearance(p, uControls));
  float art = smoothstep(uArt.x, uArt.x + uArt.w, p.x)
            * smoothstep(0., 72., p.y - uArt.y)
            * smoothstep(0., 52., uArt.z - p.y);
  float peak = 0.;
  vec3 mean = vec3(0.);
  for (int y = -2; y <= 2; ++y) {
    for (int x = -2; x <= 2; ++x) {
      vec2 uv = (p + vec2(x, y) * cellSize * 0.24) / uRes;
      vec3 rgb = texture(uContent, uv).rgb;
      peak = max(peak, max(max(rgb.r, rgb.g), rgb.b));
      mean += rgb * 0.04;
    }
  }
  float quiet = 1. - smoothstep(0.10, 0.36, peak);
  float light = dot(mean, vec3(0.26, 0.58, 0.16));

  // Each column has its own clock and a pause before the next trail.
  float col = id.x + (farLayer ? 43.5 : 0.);
  float seed = hash(vec2(col, 4.));
  float depth = hash(vec2(col, 65.));
  float speed = mix(6., 15., seed);
  float period = mix(35., 84., hash(vec2(col, 12.)));
  float trail = mix(13., 34., hash(vec2(col, 36.)));
  float phase = uTime * speed + period * hash(vec2(col, 3.)) - id.y;
  float age = mod(phase, period);
  float head = 1. - smoothstep(0.15, 1.8, age);
  float tail = max(0., 1. - age / trail);
  float cycle = floor(phase / period);
  float sparkle = hash(id + vec2(37. * cycle, 9.));
  float ink = tail * (0.25 + 0.75 * tail) * (0.43 + 0.56 * sparkle) + 0.58 * head;
  ink *= mix(0.33, 1.12, depth);

  // The decrypt boundary breaks into strips while the center clears fully.
  float radius = uPointer.z;
  float distanceToPointer = length(p - uPointer.xy) / radius;
  float stagger = (seed - 0.5) * 0.23 + (sparkle - 0.5) * 0.08;
  float edge = distanceToPointer + stagger;
  float reveal = (1. - smoothstep(0.56, 1.08, edge)) * uPointer.w;
  float rim = (1. - smoothstep(0., 0.19, abs(edge - 0.92))) * uPointer.w;

  // A press sends a short waterfall through the surrounding columns.
  vec2 d = (p - uTap.xy) / radius;
  float elapsed = uTap.z - abs(d.x) * 0.19 - 0.10 * seed;
  float front = elapsed * (1.85 + depth) - d.y - 0.10;
  float pulse = smoothstep(0., 0.07, elapsed) * (1. - smoothstep(0.45, 0.88, elapsed))
              * (1. - smoothstep(0.2, 1.14, abs(d.x)))
              * smoothstep(-0.10, 0.0, front) * (1. - smoothstep(0., 0.78, front));
  float surge = rim * 0.56 * sparkle + pulse * 1.5;
  float ambient = 0.27 * quiet * mix(0.23, 1., space) * mix(0.27, 1., clearance(p, uCode));
  float volume = mix(ambient, 0.60 + 1.1 * light, art * space);
  ink = (ink + surge) * volume * (1. - reveal);
  if (farLayer) ink *= 0.49;

  // Stable trails with a few individually changing characters, never a
  // full-screen text shuffle. The head writes a new sequence on every pass.
  float tick = floor(uTime * (0.45 + sparkle * 1.9) + seed);
  float glyph = hash(id + vec2(cycle * 71. + step(0.74, sparkle) * tick, col));
  // The two grids share the ink and reveal channels, leaving one channel
  // in each for the image mask and the clear space around live controls.
  outColor = vec4((floor(glyph * uGlyphCount) + 1.) / 255., min(1., ink * 0.68),
                  farLayer ? space : art, reveal);
}`;

export const MATRIX_COMPOSITE = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uContent;
uniform sampler2D uCells;
uniform sampler2D uAtlas;
uniform vec2 uAtlasGrid;
uniform vec2 uAtlasPad;
const vec3 EMERALD = vec3(0.21, 1., 0.23);
uniform float uMaxX;
uniform bool uCrisp;
${GRID}

// The atlas has room for a halo on each character. The grid's linear
// sample gives adjacent cells a little reflected light from bright heads.
vec3 phosphor(vec4 data, vec2 pos, float offset, float scale) {
  float energy = data.g;
  if (energy < 0.001) return vec3(0.);
  float glyph = floor(data.r * 255. + 0.5);
  vec2 tile = vec2(mod(glyph, uAtlasGrid.x), floor(glyph / uAtlasGrid.x));
  vec2 uv = (tile + mix(uAtlasPad, 1. - uAtlasPad, fract(pos))) / uAtlasGrid;
  float level = log2(64. / (uCell.y * scale));
  float ink = textureLod(uAtlas, uv, level - 0.44).a;
  float blur = textureLod(uAtlas, uv, level + 1.68).a;
  vec3 falling = mix(EMERALD * vec3(0.1, 0.92, 0.61), EMERALD, smoothstep(0., 0.44, energy));
  vec3 hot = mix(falling, vec3(0.79, 1., 0.94), smoothstep(0.50, 0.82, energy));
  vec2 coord = (pos + vec2(0., offset)) / vec2(textureSize(uCells, 0));
  float glow = texture(uCells, coord).g;
  return hot * ink * energy * 2.32 + falling * (blur * energy * 0.85 + glow * glow * 0.21);
}

void main() {
  vec2 uv = vec2(vUv.x, 1. - vUv.y);
  if (uv.x > uMaxX) {
    outColor = vec4(0.);
    return;
  }
  vec4 raw = texture(uContent, uv);
  if (uCrisp) {
    outColor = raw;
    return;
  }

  vec2 pos = uv * uRes / uCell;
  vec2 farPos = pos / FAR_SCALE;
  vec4 frontCell = texelFetch(uCells, ivec2(pos), 0);
  vec4 back = texelFetch(uCells, ivec2(farPos) + ivec2(0, uNearRows), 0);
  vec2 size = vec2(textureSize(uCells, 0));
  vec4 field = texture(uCells, vec2(pos.x, min(pos.y, uNearRows - 0.5)) / size);
  float space = texture(uCells, vec2(farPos.x, uNearRows + max(farPos.y, 0.5)) / size).b;
  float encrypted = field.b * (1. - mix(field.a, frontCell.a, 0.46));
  float light = dot(raw.rgb, vec3(0.26, 0.58, 0.16));
  vec3 dark = raw.rgb * 0.038 + vec3(0.003, 0.059, 0.022) * light;
  // Keep the bright caption text and green theme ink intact.
  float green = raw.g - max(raw.r, raw.b);
  float ink = max(smoothstep(0.04, 0.25, green),
                  smoothstep(0.34, 0.66, min(raw.r, min(raw.g, raw.b))));
  vec3 protectedColor = mix(dark * 1.8, raw.rgb, ink);
  // Let some live color through at rest. The pointer still clears the tint fully.
  vec3 base = mix(raw.rgb, mix(protectedColor, dark, space), encrypted * 0.83);
  vec3 rain = phosphor(frontCell, pos, 0., 1.) + phosphor(back, farPos, uNearRows, FAR_SCALE);
  outColor = vec4(base + rain, raw.a);
}`;
