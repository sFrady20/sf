// Night uses the same HTML capture and wind buffers as Clouds. The large
// atmospheric shapes are sampled at field resolution. Stars, lunar features
// and the captured page stay sharp in the final pass.
const noise = `
float hash(vec2 p) {
  vec3 v = fract(p.xyx * vec3(.1031, .1030, .0973));
  v += dot(v, v.yzx + 33.33);
  return fract((v.x + v.y) * v.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f *= f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
}

float billow(vec2 p) {
  float v = 0.0;
  float weight = .49;
  for (int i = 0; i < 6; i++) {
    float n = noise(p);
    v += mix(n, 1.0 - abs(2.0 * n - 1.0), .27) * weight;
    p = mat2(1.76, 1.23, -1.23, 1.76) * p + vec2(11.7, 7.1);
    weight *= .52;
  }
  return v;
}
`;

export const NIGHT_FIELD = `#version 300 es
precision highp float;
out vec4 outColor;
uniform vec2 uResolution;
uniform vec2 uOffset;
uniform float uTime;

${noise}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec2 aspect = vec2(uResolution.x / uResolution.y, 1.);
  vec2 p = uv * aspect;
  vec2 scroll = uOffset * aspect;
  // Two cloud banks move at different depths. The high cirrus doubles as
  // the scattered light in the star belt.
  vec2 drift = vec2(-uTime * .022, uTime * .003);
  vec2 flow = p + scroll * .35;
  vec2 curl = vec2(noise(flow * 3. + drift), noise(flow * 5. - drift));
  vec2 warp = curl + .58 * vec2(noise(flow * 13. + drift), noise(flow * 16. - drift));
  float distant = billow((p + scroll * .19) * vec2(8., 12.) + warp + drift);
  float nearCloud = billow((p + scroll * .52) * vec2(6., 8.) + warp + 4.1 + 1.97 * drift);
  float cirrus = billow((p + scroll * .07) * vec2(3., 4.) + curl * .7 - 3.);
  outColor = vec4(distant, nearCloud, cirrus, 1.);
}
`;

export const NIGHT_COMPOSITE = `#version 300 es
precision highp float;
out vec4 outColor;
uniform sampler2D uField;
uniform sampler2D uContent;
uniform sampler2D uWind;
uniform vec2 uResolution;
uniform vec2 uContentScale;
uniform vec2 uView;
uniform vec4 uArt;
uniform vec2 uCopyEnd;
uniform float uStage;
uniform float uScroll;
uniform float uTime;
uniform float uWindAmt;

${noise}

float stars(vec2 p, float pitch, float seed) {
  vec2 cell = floor(p / pitch) + seed;
  float brightness = hash(cell);
  vec2 center = vec2(hash(cell + 10.), hash(cell - 9.)) * .76 + .12;
  vec2 offset = (fract(p / pitch) - center) * pitch;
  float d2 = dot(offset, offset);
  float twinkle = .82 + .18 * sin(uTime * (1.1 + brightness) + seed + cell.x * 4.3 + cell.y);
  float core = exp(-d2 / (.16 + brightness * .55));
  float rays = exp(-min(abs(offset.x),abs(offset.y)) * 3.5 - d2 * .055);
  return brightness * brightness * twinkle *
    (core + smoothstep(.96, 1., brightness) * (rays + .17 * exp(-d2 * .12)));
}

float meteor(vec2 p) {
  float cycle = floor((uTime + 12.0) / 19.);
  float t = mod(uTime + 12.0, 19.);
  if (t >= 1.15) return 0.;
  vec2 start = vec2(.92 - .34 * hash(vec2(cycle, 7.)), .14 + .18 * hash(vec2(4., cycle)));
  vec2 dir = vec2(-.84, .543);
  float span = min(uView.x * .44, 410.);
  vec2 delta = p - start * uView - dir * t * span;
  float along = dot(delta,dir);
  float across = abs(dot(delta, vec2(-dir.y,dir.x)));
  float trail = exp(-across * 1.9 + min(0., along) * 8. / span) * step(along, 0.);
  return (trail + exp(-dot(delta,delta) * .18)) * smoothstep(.0, .18, t) * (1. - smoothstep(.42, 1.15, t));
}

// A low sun catches the limb of a sphere. The unlit side still has faint
// earthshine, with the same relief and maria as the illuminated crescent.
vec3 moon(vec3 sky, vec2 p, float radius) {
  float d = length(p);
  float aa = 1. / radius;
  if (d >= 1. + aa) return sky;
  float z = sqrt(max(0., 1. - dot(p, p)));
  float light = dot(vec3(p, z), normalize(vec3(.49, .66, -.885)));
  vec2 surface = p / (.5 + .5 * z);
  float dust = billow(surface * 5.);
  float rock = .35 * dust + .46 * noise(surface * 4. + dust) + .19 * noise(surface * 42.);
  vec3 earthshine = vec3(.034,.021,.085) + vec3(.028,.026,.057) * rock;
  vec3 silver = mix(vec3(.46,.37,.75), vec3(1.03,.955,1.16), smoothstep(.24,.69,rock));
  vec3 disk = mix(earthshine, silver, smoothstep(-.04, .15, light + (dust - .5) * .11));
  disk += vec3(.43,.335,.56) * exp(-abs(1. - d) * 42.) * (.17 + max(0., light));
  return mix(sky, disk, 1. - smoothstep(1. - aa, 1. + aa, d));
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec2 pageUV = vec2(uv.x, 1. - uv.y);
  vec2 px = pageUV * uView;
  vec3 page = texture(uContent, pageUV * uContentScale).rgb;
  vec3 field = texture(uField, uv).rgb;
  float wind = texture(uWind, uv).r * uWindAmt;
  float mobile = step(uView.x - 1., uArt.z);
  bool home = uArt.z > 0.;
  vec2 art = (px - uArt.xy) / max(vec2(1.), uArt.zw);
  float stage = smoothstep(.53, 1., uStage / uView.y);
  vec2 center = home ? uArt.xy + uArt.zw * mix(vec2(.644,.373), vec2(.62,.40), mobile)
                     : vec2(uView.x * .83, 85. + .13 * uView.y);
  float radius = home ? min(.16 * uArt.w, .125 * uArt.z) : min(56., .082 * uView.x);
  vec2 lunar = (px - center) / radius;

  // The moving artwork lights the atmosphere. Detect type against its
  // local background to keep labels and controls clear of the highlights.
  vec3 local = textureLod(uContent, pageUV * uContentScale, 3.).rgb;
  vec3 weights = vec3(.299, .587, .114);
  float luma = dot(page, weights);
  float contrast = luma - dot(local, weights);
  float ink = smoothstep(.06, .33, contrast);
  float daylight = smoothstep(.05, .34, luma);
  float horizon = home ? art.y : pageUV.y;
  // Use the actual introduction bounds so text wraps and the mobile
  // button row still have a quiet sky, even with a very bright shader.
  float edgeDistance = mix(px.x - uCopyEnd.x, px.y - uCopyEnd.y, mobile);
  float right = smoothstep(0., mix(130., 30., mobile), edgeDistance);
  float copy = home ? (1. - right) * (1. - smoothstep(.83, 1., art.y)) : 0.;
  float artWeight = home ? mix(smoothstep(.0,.14,art.x), smoothstep(.0,.06,art.y), mobile)
                         * (1. - smoothstep(.92, 1., art.y)) : 0.;
  // Preserve the copy and the playback controls, but let high-contrast
  // details in the artwork light the same sky as the surrounding pixels.
  if (home) {
    float openSky = smoothstep(0., 12., edgeDistance) * (1. - smoothstep(.75, .81, art.y));
    float type = max(smoothstep(.025, .175, contrast), smoothstep(.72, .80, luma));
    ink = mix(ink, type, copy) * (1. - openSky);
  }
  float vignette = smoothstep(.19, .51, length(pageUV - .5));
  float focus = home ? artWeight : stage * (.19 + .48 * vignette)
                                  * (1. - smoothstep(.74, .86, horizon));
  float skyMask = max(1. - daylight, focus) * (1. - ink);
  vec3 aurora = page * vec3(.108,.078,.177) + vec3(.052,.036,.104) * luma;
  vec3 sky = mix(page, aurora * (1. - copy * .54), home ? smoothstep(.0, .17, artWeight) : stage * .59);
  sky += vec3(.019,.014,.055);

  vec2 farPx = px + vec2(0., uScroll * .08);
  float band = (farPx.y - uView.y * .3 + (farPx.x - .58 * uView.x) * .42) / uView.y;
  float haze = exp(-abs(band + (field.b - .5) * .19) * 16.);
  sky += vec3(.208,.108,.38) * haze * smoothstep(.35,.77,field.b) * (1. - copy * .76);
  float pins = stars(farPx, 15., 13.) * (.25 + 1.13 * haze) + stars(farPx, 52., 41.);
  sky += vec3(.94,.91,1.) * (pins + meteor(px)) * mix(.46, 1., max(focus, haze)) * (1. - copy * .83);

  // Keep the crescent and its halo in the homepage hero. On other pages
  // the same light direction only shapes the cloud banks.
  if (home) {
    float d = length(lunar);
    float moonlight = smoothstep(-.8, .8, dot(lunar, vec2(.6, .8)));
    sky += vec3(.14,.088,.24) * exp(-.60 * d) +
           vec3(.47,.37,.69) * exp(-abs(d - 1.) * 4.5) * moonlight;
    sky = moon(sky, lunar, radius);
  }

  // The bright edges follow the thickness of cloud between each point and
  // the moon. The near bank can obscure the backlit one independently.
  float scale = home ? uArt.w : uView.y;
  float arch = smoothstep(.3, 3.6, abs(lunar.x));
  float depth = (horizon - .65) * 2.04 + arch * .29;
  vec2 mass = (field.rg - .5) * vec2(1.06, 1.19) + depth - vec2(.0, .30) - wind * .50;
  vec2 clouds = smoothstep(vec2(-.085),vec2(.059),mass);
  vec2 towards = normalize(vec2(-lunar.x, lunar.y) + .0001) * scale / uView;
  vec2 shade = .63 * texture(uField, uv + towards * .019).rg
             + .37 * textureLod(uField, uv + towards * .054, 2.).rg;
  vec2 scatter = clamp((field.rg - shade) * 2.2 + .36, 0., 1.);
  vec2 edge = exp(-abs(mass - .012) * vec2(11., 14.)) * (.38 + scatter);
  float lit = exp(-abs(lunar.x) * .46);
  vec3 glowColor = mix(vec3(.25,.24,.52), vec3(1.,.80,.939), lit);
  vec3 farCloud = vec3(.092,.067,.23) + vec3(.16,.09,.22) * scatter.r + glowColor * (edge.r * .86 + lit * .19);
  vec3 nearCloud = vec3(.026,.021,.094) + vec3(.12,.085,.26) * scatter.g + glowColor * edge.g * .55;
  vec3 bank = mix(sky, farCloud, clouds.x);
  bank = mix(bank, nearCloud, clouds.y);
  if (home && horizon > .58 && horizon < 1.) {
    // Distant ridges sit in the luminous gap below the clouds.
    vec2 pos = vec2(lunar.x * .71, 6.);
    float ridge = billow(pos);
    float hill = horizon - .87 + .26 * (ridge - .47) + arch * .04;
    vec3 rock = vec3(.052,.039,.148) + vec3(.25,.19,.41)
              * (1. - smoothstep(0.,.065,hill)) * clamp(.3 + 3. * (ridge - field.r), .0, 1.);
    bank = mix(bank, rock, smoothstep(-.003,.003,hill));
    float treeLine = horizon - .95 + .17 * (billow(pos * 1.34 + 42.) - .47) + arch * .053;
    bank = mix(bank, vec3(.015,.012,.053), smoothstep(-.002,.002,treeLine));
  }
  float reach = home ? (.095 + .905 * right) : mix(.4, .83, stage);
  float fade = 1. - smoothstep(.88, 1., horizon);
  sky = mix(sky, bank, reach * fade);
  float mist = smoothstep(.5, .89, field.r + field.g * .25 - wind);
  sky += vec3(.038,.026,.064) * mist;

  float frame = home ? 1. : mix(.51, .93, stage);
  vec3 result = mix(page, sky, skyMask * frame);
  result = mix(result, vec3(.25,.19,.49), (1. - skyMask) * mist * .06);
  outColor = vec4(result, 1.);
}
`;
