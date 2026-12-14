// Wet glass in front of the page. Geometry is in CSS pixels, with +Y down,
// so a bead stays on the pane when the document underneath it scrolls.
export const rainGlassFragment = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uContent;
uniform sampler2D uTrail;
uniform vec2 uResolution;
uniform float uTime;
uniform float uIntensity;
uniform float uScale;
uniform float uDropWidth;
uniform float uDropLength;
uniform float uRefraction;
uniform float uBlur;
uniform float uVignette;
uniform float uFallSpeed;
uniform float uWiggle;
uniform float uStaticDrops;
uniform float uMaxX;
uniform float uWipe;
uniform float uDry;
uniform float uWipeDistort;
uniform vec3 uTint;
uniform float uTintStrength;
uniform float uHasContent;

vec3 hash(vec2 cell) {
  vec3 p = fract(cell.xyx * vec3(.1031, .11369, .13787));
  p += dot(p, p.yzx + 19.19);
  return fract((p.xxy + p.yzz) * p.zyx);
}

// xy is the slope across the cap, z the signed distance inside its rim,
// w its radius. Blending the slopes where beads meet gives a liquid neck
// without repeatedly evaluating the rain field for finite differences.
void joinWater(inout vec4 water, vec2 q, float radius) {
  float depth = (1.0 - length(q)) * radius;
  float bridge = clamp(.23 * min(radius, water.w), .24, 1.25);
  float k = clamp(.5 + .5 * (depth - water.z) / bridge, 0., 1.);
  water = mix(water, vec4(q, depth, radius), k);
  water.z += bridge * k * (1. - k);
}

void beads(inout vec4 water, vec2 point, float size, float amount, float wet) {
  vec2 grid = point / size;
  vec3 rnd = hash(floor(grid));
  if (rnd.z > amount || wet <= .01) return;
  vec2 p = fract(grid) - .5 - (rnd.xy - .5) * .64;
  float r = fract(rnd.z * 19.7);
  float radius = (.034 + .087 * r*r) * wet * uDropWidth;
  // Small beads condense slowly at different rates on the same spot.
  float phase = fract(uTime * (.015 + rnd.x * .024) + rnd.y);
  radius *= .77 + .23 * (4. * phase * (1. - phase));
  if (dot(p,p) > .039) return;
  vec2 q = p / max(.0001, radius);
  q.x += (.12 * rnd.y - .055) * q.y + .09 * q.x * q.y;
  q.y /= (.94 + .26 * rnd.x) * uDropLength;
  joinWater(water, q, radius * size);
}

// The path is fixed to the pane. Each runner hesitates under surface tension,
// accelerates, then leaves a narrowing filament which breaks up into beads.
void rivulet(inout vec4 water, inout float wash, vec2 point, float size,
             float time, float wet, float amount) {
  float pitch = size * 13.;
  float span = size * 67.;
  float lane = floor(point.x / pitch);
  vec3 seed = hash(vec2(lane, size));
  float progress = time * (.075 + .105 * seed.y) + seed.x;
  float phase = progress * 6.2831853;
  float travel = progress - .149 * sin(phase);
  float row = point.y / span - travel;
  vec3 drop = hash(vec2(lane, floor(row + .79)) + size);
  float volume = smoothstep(drop.z, drop.z + .095, amount);
  if (volume == 0.) return;
  float dy = (fract(row + .79) - .79) * span;
  float speed = .5 - .5 * cos(phase);
  float y = point.y / size + seed.z * 127.;
  float drift = sin(y*.34 + .55*sin(y*.77)) + .31*sin(1.23*y) + .09*sin(3.5*y);
  float dx = point.x - (lane + .22 + seed.z * .56) * pitch - drift * size * .54 * uWiggle;
  float radius = size * (.54 + .68 * drop.x) * uDropWidth * volume;
  float wake = max(0., -dy) / (span * (.22 + .52 * drop.y));
  float fade = 1. - smoothstep(.07, 1., wake);
  wash = max(wash, fade * (1. - smoothstep(.5, 1.36, abs(dx) / radius))
    * (1. - smoothstep(0., radius, dy)));
  if (abs(dx) > 1.5*radius + 2. || dy > 2.*radius || fade == 0. || wet < .01) return;

  float width = radius * wet;
  float stretch = 1. + (.19 + 1.15 * speed) * (1. - smoothstep(-radius, radius, dy));
  vec2 head = vec2(dx, dy / (stretch * uDropLength)) / width;
  head.x *= 1. - .13 * clamp(head.y, -1., 1.);
  joinWater(water, head, width);

  if (dy < 0.) {
    float neck = smoothstep(.0, .8, wake);
    float wave = .5 + .5 * sin(y*2.62 + 1.4*sin(y*.97));
    float thread = width * (.28 + .075*sin(y*.71) + .055*sin(y*3.14));
    thread *= fade * (1. - neck * (1.54 - 1.48 * wave*wave));
    if (thread > .16) joinWater(water, vec2(dx/thread, .42*wave - .19), thread);
  }
}

vec3 page(vec2 uv, float lod) {
  return textureLod(uContent, clamp(uv, vec2(0.), vec2(uMaxX, 1.)), lod).rgb;
}

// A drop is a short-focus lens. It inverts a patch of the captured page,
// catches the cold sky above, and concentrates that light along its lower rim.
vec3 waterLight(vec2 uv, vec4 water, vec3 base, float clarity, float lens) {
  // Subpixel drops can have arbitrarily steep slopes in their AA fringe.
  vec2 q = water.xy / max(1., length(water.xy));
  float r = length(q);
  vec2 shift = q * water.w * (1.42 + r*r * 1.78) * lens;
  vec3 inside = page(uv - shift / uResolution, .2 + r*r * 1.55);
  vec3 sky = vec3(.68, .88, 1.);
  vec3 body = mix(inside * vec3(.73,.86,.94), vec3(.02,.075,.12), .25);
  body *= .74 + .34 * q.y;
  float rim = smoothstep(.66, .99, r);
  float caustic = max(0., q.y - q.x*.18) * (1. - smoothstep(.73, 1., r));
  float highlight = 1. - smoothstep(.025, .18, length((q - vec2(-.28,-.55)) * vec2(.76, 1.37)));
  float reflected = smoothstep(.35, .84, -q.y - .32*q.x) * (1. - rim);
  float skyArc = smoothstep(.82,.97,r) * max(0., -q.y + .23*q.x);
  body = mix(body, vec3(.008,.035,.054), rim * .84);
  float glint = smoothstep(.49, .86, q.x) * (1. - smoothstep(.84, 1., r));
  body += sky * (.04 + reflected*.29 + 1.17 * caustic * caustic + skyArc*.74);
  body += vec3(.81,.94,1.) * glint * (.32 + .62 * q.y);
  body += vec3(.94,.99,1.) * (highlight + .48 * smoothstep(.53, .72, caustic));
  return mix(base, body, clarity);
}

void main() {
  if (vUv.x > uMaxX) { outColor = vec4(0.); return; }
  vec2 uv = vec2(vUv.x, 1. - vUv.y);
  vec2 px = uv * uResolution;
  float scale = uScale / .45 * (1. + .3 * (1. - smoothstep(420., 890., uResolution.x)));
  vec2 point = px * scale;
  float rain = clamp(uIntensity, 0., 1.25);
  float sweep = max(0., texture(uTrail, vUv).r - uDry) * uWipe;
  vec2 lip = clamp(vec2(dFdx(sweep), -dFdy(sweep)) * 14., -1., 1.);
  float wet = 1. - smoothstep(.08,.88,sweep);
  float time = uTime * uFallSpeed;
  float storm = .78 + .22 * sin(time*.39);
  float wash = 0.;
  vec4 water = vec4(0.,0.,-9.,0.);
  rivulet(water, wash, point + 172., 11., time, wet, rain * 1.16);
  rivulet(water, wash, point + 63., 6., time, wet, rain * storm);
  float damp = wet * (1. - smoothstep(.0, .94, wash));
  // Patchy condensation leaves quiet pockets between denser clusters.
  float density = uStaticDrops * rain * 5.;
  float cluster = .89 + .32 * sin(point.x*.021 + sin(point.y*.03)) * cos(point.y*.017);
  beads(water, point, 142., density * .68, damp);
  beads(water, point + 5., 61., density * .88, damp * cluster);
  beads(water, point + 11., 27., density * .69, damp * cluster);
  beads(water, point + 7., 11., density * .47, damp * cluster);

  float edge = smoothstep(.07,.83,length((uv - .5)*vec2(1.1,1.)));
  float clear = max(sweep, wash);
  vec3 original = page(uv, 0.);
  vec3 diffuse = page(uv, 3.05);
  // Keep letters and controls in focus while larger colour fields glow.
  vec3 delta = abs(original - diffuse);
  float detail = max(max(delta.r, delta.g), delta.b);
  float ink = smoothstep(.022, .14, detail);
  float light = min(min(original.r, original.g), original.b);
  float shield = smoothstep(.24, .64, light);
  float chroma = max(max(original.r, original.g), original.b) - light;
  // Ease the water's contrast immediately around fine, low-chroma type.
  float fine = max(smoothstep(.012,.085,detail), .79*shield)
    * (1. - smoothstep(.1,.27,chroma));
  float air = (1. - clear) * (1. - shield);
  float cloud = .5 + .5 * sin(uv.x*4.7 - uv.y*2.9 + time*.13);
  float haze = clamp(uBlur * (1. + cloud * .85 + edge*.54), 0., 1.);
  vec3 glass = mix(original, diffuse, air * haze * (1. - ink));
  float value = dot(glass,vec3(.21,.72,.07));
  vec3 cool = mix(glass, vec3(value), .35) * vec3(.62,.80,.94);
  cool += uTint * (.031 + .088 * cloud + .067 * edge) * vec3(.46, .94, 1.1);
  glass = mix(glass, cool, air * clamp(uTintStrength * 2.6, 0., 1.));
  glass *= 1. - edge * uVignette * .42 * (1. - shield);
  glass += max(original - diffuse, 0.) * (1. - shield) * (.18 + .26*fine);
  float ridge = min(1., length(lip));
  if (ridge > .01) {
    vec3 streak = page(uv + lip * uWipeDistort / uResolution, .4);
    glass = mix(glass, streak + vec3(.022,.06,.092), .54 * ridge * (1. - ink));
  }

  float clarity = (1. - max(ink * .91, fine * .84)) * smoothstep(.16,1.4,water.w);
  float coverage = smoothstep(-.6*scale,.6*scale,water.z);
  float shadow = .47 * smoothstep(-2.*scale,0.,water.z) * clarity;
  vec3 col = glass * (1. - shadow);
  if (coverage > .0) {
    col = mix(col, waterLight(uv, water, glass, clarity, uRefraction*4./scale), coverage);
  }
  float alpha = max(uHasContent, coverage * clarity);
  outColor = vec4(col * alpha, alpha);
}`;
