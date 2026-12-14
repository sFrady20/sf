import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { chromium } from "playwright-core";

const base = new URL(process.env.PORTFOLIO_URL ?? "http://127.0.0.1:3260");
const local = (path) => new URL(path, base);
const illustratedThemes = ["Alien", "Matrix", "Night", "Rain"];
let browser;

before(async () => {
  browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL ?? "chrome",
    headless: true,
  });
});
after(async () => browser?.close());

async function open(t, path, width = 1280, height = 800, reducedMotion = "reduce") {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return url.origin === base.origin ? route.continue() : route.abort();
  });
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  page.setDefaultTimeout(12000);
  page.setDefaultNavigationTimeout(30000);
  await page.goto(local(path).href, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.locator("main").waitFor();
  return page;
}

test("public index, text, sitemap, metadata and project media agree", async () => {
  const json = await fetch(local("/portfolio.json")).then((res) => res.json());
  const text = await fetch(local("/llms.txt")).then((res) => res.text());
  const sitemap = await fetch(local("/sitemap.xml")).then((res) => res.text());
  const paths = new Set();
  for (const p of json.projects) {
    const { pathname } = new URL(p.url);
    assert.ok(!paths.has(pathname), "Duplicate " + pathname);
    paths.add(pathname);
    assert.ok(text.includes(p.url) && sitemap.includes(p.url), p.url);
    assert.ok(existsSync("public" + new URL(p.image).pathname), p.image);
    const res = await fetch(local(pathname));
    assert.equal(res.status, 200, pathname);
    const html = await res.text();
    assert.ok(html.includes('rel="canonical" href="' + p.url + '"'), pathname);
    assert.ok(html.includes('<meta property="og:image" content="' + p.image + '"'), p.image);
    const scripts = [...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)];
    const article = scripts
      .map(([, data]) => JSON.parse(data))
      .find((x) => x["@type"] === "Article");
    assert.equal(article?.description, p.description);
    assert.equal(article?.url, p.url);
    for (const [, file] of html.matchAll(/<video[^>]*src="([^"]+)"/g)) {
      assert.ok(existsSync("public" + file), file);
    }
    assert.doesNotMatch(html, /<video[^>]*autoplay/i);
  }
  assert.ok(paths.size >= 23);
  assert.match(json.projects.find((p) => p.name === "DealerRev").description, /one of three/i);
  assert.doesNotMatch(text, /co-founder.{0,30}DealerRev|DealerRev.{0,60}co-founder/i);
  assert.equal((await fetch(local("/work/not-a-project"))).status, 404);
});

test("short menu, Escape, resize, scroll and keyboard navigation", async (t) => {
  const page = await open(t, "/", 375, 530);
  const toggle = page.getByRole("button", { name: "Open menu" });
  await toggle.click();
  const dialog = page.getByRole("dialog");
  const contact = dialog.getByRole("link", { name: /Get in touch/ });
  await contact.waitFor();
  const bounds = await contact.boundingBox();
  assert.ok(bounds.y + bounds.height <= 530);
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "detached" });
  await page.waitForFunction(
    () => document.activeElement?.getAttribute("aria-label") === "Open menu",
  );
  await toggle.press("Enter");
  await dialog.waitFor();
  await page.setViewportSize({ width: 844, height: 390 });
  await dialog.waitFor({ state: "detached" });
  await page.waitForFunction(() => getComputedStyle(document.body).overflowY !== "hidden");
  await page.mouse.wheel(0, 200);
  await page.waitForFunction(() => scrollY > 0);
  await page.getByRole("navigation", { name: "Primary" }).getByText("About").click();
  await page.waitForURL("**/#about", { waitUntil: "commit" });
  await page.getByText("NCR Corporation", { exact: true }).click();
  await page.getByText(/I brought NCR/).waitFor();
  await page.getByRole("link", { name: "Steven Frady home" }).click();
  await page.waitForFunction(() => scrollY === 0);
});

test("the homepage shader starts on Wobble Function and animates on arrival", async (t) => {
  const page = await open(t, "/", 960, 720, "no-preference");
  const artwork = page.getByRole("group", { name: "Featured shaders" });
  const pause = artwork.getByRole("button", { name: "Pause shader" });
  const play = artwork.getByRole("button", { name: "Play shader" });
  const canvas = artwork.locator("canvas");
  const initial = artwork.getByRole("link", { name: /^Wobble Function$/i });
  assert.equal(await initial.getAttribute("href"), "/shaders/genuary/2024/13");
  await pause.waitFor();
  await canvas.waitFor();
  await page.waitForFunction(() => {
    const player = document.querySelector(".artwork > [data-canvasui-clear]");
    return player && getComputedStyle(player).opacity === "1" && !player.querySelector("i");
  });
  const first = await canvas.screenshot();
  const second = await canvas.screenshot();
  assert.ok(!first.equals(second), "Expected live shader frames without a click");
  await pause.click();
  await play.waitFor();
  await play.click();
  await artwork.getByLabel("Next shader").click();
  await artwork.getByRole("link", { name: /^TAU$/i }).waitFor();
  await pause.waitFor();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await play.waitFor();
});

function supportsHtmlInCanvas(page) {
  return page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.setAttribute("content", "drawable");
    return canvas.content === "drawable" && !!canvas.getContext("2d").drawElementImage;
  });
}

test("the live hero fades without seams inside HTML-in-canvas themes", async (t) => {
  const page = await open(t, "/", 1723, 984, "no-preference");
  if (!await supportsHtmlInCanvas(page)) return t.skip("HTML-in-canvas is unavailable in this browser");
  await page.getByLabel("Change theme").click();
  await page.getByRole("button", { name: "Night", exact: true }).click();
  await page.keyboard.press("Escape");

  // Fractional zoom can put the DOM and WebGL edges on different pixels.
  for (const [width, height, zoom] of [[1723, 984, 1], [1723, 984, 1.125], [391, 780, 1]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate((value) => { document.documentElement.style.zoom = String(value); }, zoom);
    await page.waitForFunction(() => {
      const art = document.querySelector(".artwork");
      const capture = art?.closest("canvas");
      if (!capture || !art.querySelector("canvas") || art.querySelector("i")) return false;
      const box = capture.getBoundingClientRect();
      const rect = art.getBoundingClientRect();
      if (capture.clientWidth !== capture.width || capture.clientHeight !== capture.height) return false;
      const ctx = capture.getContext("2d");
      const x = (u) => Math.floor((rect.left - box.left + u * rect.width) * capture.width / box.width);
      const y = (v) => Math.floor((rect.top - box.top + v * rect.height) * capture.height / box.height);
      const background = ctx.getImageData(x(.81), y(1) + 6, 1, 1).data;
      const delta = (left, top, width, height) => {
        const pixels = ctx.getImageData(left, top, width, height).data;
        return Math.max(...pixels.map((v, i) => Math.abs(v - background[i % 4])));
      };
      // Scan across the boundary itself, including the first pixel outside.
      const edge = innerWidth <= 760
        ? delta(x(.81), y(0) - 2, 1, 7)
        : delta(x(0) - 2, y(.066), 7, 1);
      return edge < 12 && delta(x(.81), y(1) - 4, 1, 7) < 12 && delta(x(.81), y(.5), 1, 1) > 40;
    });
  }
});

test("the gallery still and navigation work without WebGL", async (t) => {
  const page = await open(t, "/work", 375, 812, "no-preference");
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === "webgl2" ? null : getContext.call(this, type, ...args);
    };
  });
  await page.goto(local("/").href);
  const artwork = page.getByRole("group", { name: "Featured shaders" });
  await artwork.getByText("WebGL unavailable").waitFor();
  await artwork.locator("img").evaluate((image) => image.decode());
  await artwork.getByRole("link", { name: /^Wobble Function$/i }).waitFor();
  await artwork.getByLabel("Previous shader").click();
  await artwork.getByRole("link", { name: /^VHS$/i }).waitFor();
  assert.equal(await artwork.locator("canvas").count(), 0);
  await artwork.getByRole("link", { name: /^VHS$/i }).click();
  const stage = page.locator("#shader");
  await stage.getByText("WebGL unavailable").waitFor();
  await stage.locator("img").evaluate((image) => image.decode());
  assert.equal(await stage.getByRole("button", { name: "Record" }).count(), 0);
  await stage.getByRole("link", { name: "View code" }).click();
  await page.getByRole("link", { name: "View source on GitHub" }).waitFor();
  await page.getByRole("link", { name: "More shaders" }).click();
  await page.getByRole("link", { name: /View source code for shader/ }).first().waitFor();
  await page.locator("main img").first().evaluate((image) => image.decode());
  assert.equal(await page.locator("main canvas").count(), 0);
});

test("featured work, reduced motion, theme switching and command search", async (t) => {
  const page = await open(t, "/");
  const main = page.getByRole("main");
  const artwork = main.getByRole("group", { name: "Featured shaders" });
  assert.equal(await main.locator("canvas,video[autoplay]").count(), 0);
  assert.deepEqual(
    await main.locator("#work .feature").evaluateAll((links) => links.map((link) => link.pathname)),
    ["/work/linq", "/work/dealerrev", "/work/wanderseat"],
  );
  await page.getByLabel("Next shader").click();
  await artwork.getByRole("link", { name: /^TAU$/i }).waitFor();
  assert.ok(await page.getByLabel("Play shader").isVisible());
  assert.equal(await main.locator("canvas").count(), 0);
  await page.getByLabel("Previous shader").click();
  await artwork.getByRole("link", { name: /^Wobble Function$/i }).waitFor();
  await page.getByLabel("Change theme").click();
  await page.getByText("Light", { exact: true }).click();
  await page.waitForFunction(() => document.documentElement.classList.contains("theme-light"));
  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+k");
  await page.getByLabel("Search projects, tools and commands").fill("dealerrev");
  await page.keyboard.press("Enter");
  await page.waitForURL("**/work/dealerrev", { waitUntil: "commit" });
  await page.getByText(/I’m one of three/).waitFor();
  assert.equal(await page.locator("video").evaluate((video) => video.paused), true);
  await page.getByText("Next project", { exact: true }).scrollIntoViewIfNeeded();
  await page.getByRole("link", { name: "Steven Frady home" }).click();
  await page.waitForURL("**/#top", { waitUntil: "commit" });
  await page.waitForFunction(() => scrollY === 0);
});

test("theme accents carry through to the portfolio and survive a reload", async (t) => {
  const page = await open(t, "/");
  const picker = page.getByLabel("Change theme");
  async function accents() {
    const colors = await page.evaluate(async () => {
      const status = document.querySelector(".location .status");
      const spark = document.querySelector("#work .spark");
      await Promise.all(status.getAnimations().map((animation) => animation.finished));
      const probe = document.createElement("span");
      probe.style.color = "var(--color-primary)";
      document.body.append(probe);
      const primary = getComputedStyle(probe).color;
      probe.remove();
      const selection = getComputedStyle(spark, "::selection");
      const context = document.createElement("canvas").getContext("2d");
      function luminance(color) {
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].map((byte) => {
          const v = byte / 255;
          return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      }
      const bg = luminance(selection.backgroundColor);
      const fg = luminance(selection.color);
      return {
        primary,
        dot: getComputedStyle(status).backgroundColor,
        spark: getComputedStyle(spark).backgroundImage,
        selection: selection.backgroundColor,
        contrast: (Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05),
      };
    });
    assert.ok(colors.contrast >= 4.5, JSON.stringify(colors));
    return colors;
  }
  const original = await accents();
  await picker.click();
  await page.getByText("Light", { exact: true }).click();
  await page.waitForFunction(() => document.documentElement.classList.contains("theme-light"));
  assert.notEqual((await accents()).dot, original.dot);
  for (const name of illustratedThemes) {
    await page.getByRole("button", { name, exact: true }).click();
    await page.waitForFunction(
      (id) => document.documentElement.classList.contains(id),
      "theme-" + name.toLowerCase(),
    );
    const { primary, dot, spark, selection } = await accents();
    assert.notEqual(dot, original.dot);
    assert.equal(dot, primary);
    assert.ok(spark.includes(primary));
    assert.equal(selection, primary);
  }
  const rain = await accents();
  await page.reload();
  assert.deepEqual(await accents(), rain);
});

test("theme artwork, shuffle, keyboard navigation and legacy preferences", async (t) => {
  const page = await open(t, "/", 390, 780);
  const trigger = page.getByRole("button", { name: "Change theme" });
  const panel = page.getByRole("dialog", { name: "Themes" });
  const gallery = panel.getByRole("group", { name: "Illustrated themes" });
  const selected = gallery.getByRole("button", { pressed: true });
  const button = (name) => panel.getByRole("button", { name, exact: true });
  await page.context().addCookies([{ name: "theme", value: "custom", url: base.href }]);
  await page.reload();
  await trigger.press("Enter");
  await panel.waitFor();
  assert.equal(await panel.getByRole("radio", { name: "Dark" }).getAttribute("aria-checked"), "true");
  assert.equal(await button("Custom").count(), 0);
  assert.deepEqual(await gallery.getByRole("button").allTextContents(), illustratedThemes);
  assert.notEqual(await panel.evaluate((el) => getComputedStyle(el).backgroundColor), "rgba(0, 0, 0, 0)");
  const widths = await gallery.getByRole("button").evaluateAll((buttons) =>
    Promise.all(buttons.map(async (el) => {
      const image = new Image();
      image.src = getComputedStyle(el, "::before").backgroundImage.slice(5, -2);
      await image.decode();
      return image.naturalWidth;
    })),
  );
  assert.ok(widths.every((width) => width >= 720));
  await button("Night").press("Space");
  assert.equal(await selected.textContent(), "Night");
  await button("Shuffle themes").click();
  assert.notEqual(await selected.textContent(), "Night");
  await page.setViewportSize({ width: 320, height: 375 });
  await page.waitForFunction(() => {
    const el = document.querySelector('[role="dialog"][aria-label="Themes"]');
    const rect = el.getBoundingClientRect();
    return rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight
      && el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight;
  });
  await button("Alien").press("ArrowUp");
  await page.keyboard.press("Enter");
  assert.equal(await selected.textContent(), "Rain");
  await button("Shuffle themes").click();
  assert.notEqual(await selected.textContent(), "Rain");
  await page.keyboard.press("Escape");
  await panel.waitFor({ state: "detached" });
  await page.waitForFunction(() => document.activeElement.getAttribute("aria-label") === "Change theme");
});

const shaderPath = "/shaders/genuary/2024/13";

test("shader actions reveal the original source, handle copy denial and link to GitHub", async (t) => {
  const page = await open(t, shaderPath);
  const source = readFileSync("src/shaders/genuary/2024/13.frag.glsl", "utf8");
  const code = page.locator("#shader-code");
  const normalize = (text) => text.replaceAll("\r\n", "\n");
  assert.equal(normalize(await code.textContent()), normalize(source));
  const link = (name) => page.getByRole("link", { name });
  const button = (name) => page.getByRole("button", { name });
  await link("View code").click();
  await page.waitForURL("**#source");
  const github = "https://github.com/sFrady20/sf/blob/main/src/shaders/";
  assert.equal(await link("View source on GitHub").getAttribute("href"), github + "genuary/2024/13.frag.glsl");
  await button("Show full code").click();
  assert.ok(await code.evaluate((el) => el.clientHeight >= el.scrollHeight - 1));
  await button("Collapse code").click();
  await button("Show full code").waitFor();

  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", { value: {
      writeText: async (text) => { window.copiedText = text; },
    } });
  });
  await button("Copy code").click();
  assert.equal(normalize(await page.evaluate(() => window.copiedText)), normalize(source));
  await page.evaluate(() => {
    navigator.clipboard.writeText = async () => { throw new Error("denied"); };
  });
  await button("Copy code").click();
  const fallback = page.getByRole("dialog", { name: "Copy manually" });
  assert.equal(normalize(await fallback.getByRole("textbox").inputValue()), normalize(source));
  await fallback.getByRole("button", { name: "Done" }).click();
  await link("Back to shader").click();
  await page.waitForURL("**#shader");
  await link("More shaders").click();
  await page.waitForURL("**/shaders", { waitUntil: "commit" });
  const cards = page.getByRole("link", { name: /View source code for shader/ });
  await cards.first().waitFor();
  const hrefs = await cards.evaluateAll((nodes) => nodes.map((el) => el.href));
  assert.equal(new Set(hrefs).size, hrefs.length);
  assert.equal(await button(`All (${hrefs.length})`).count(), 1);
  for (const href of hrefs) {
    assert.ok(href.startsWith(github));
    const file = href.slice(github.length);
    assert.ok(existsSync("src/shaders/" + file));
    const response = await fetch(local("/shaders/" + file.replace(/\.frag\.glsl$/, "")));
    assert.equal(response.status, 200, file);
    assert.ok((await response.text()).includes(`href="${href}"`), file);
  }
  await button("2024").click();
  await link(/View shader titled "Wobble Function" in fullscreen/).click();
  await page.waitForURL(local(shaderPath).href);
  await page.getByRole("heading", { name: "Wobble Function" }).waitFor();
});

test("shader syntax stays legible and expanded across theme changes", async (t) => {
  const page = await open(t, shaderPath, 900, 700);
  const supported = await supportsHtmlInCanvas(page);
  const player = page.locator("#shader [data-canvasui-clear] canvas");
  const original = await player.elementHandle();
  await page.getByRole("link", { name: "View code" }).click();
  await page.getByRole("button", { name: "Show full code" }).click();
  const position = (await page.locator("#source").boundingBox()).y;
  await page.getByLabel("Change theme").click();
  const palettes = new Set();
  const themes = ["Light", "Dark", ...illustratedThemes];
  for (const theme of themes) {
    await page.getByRole("dialog").getByText(theme, { exact: true }).click();
    await page.waitForFunction((name) => document.documentElement.classList.contains("theme-" + name), theme.toLowerCase());
    const effect = supported && theme !== "Light" && theme !== "Dark";
    await page.waitForFunction((active) => {
      const capture = document.querySelector("[data-canvasui-content]");
      if (!active) return !capture;
      return capture?.querySelector(".shader-stage canvas")
        && capture.querySelector("#shader-code") && capture.querySelector(".site-footer");
    }, effect);
    assert.ok(await player.evaluate((canvas, first) => canvas === first, original));
    assert.equal((await page.locator("#source").boundingBox()).y, position, theme);
    assert.equal((await player.boundingBox()).y, 0);
    const colors = await page.locator("#shader-code").evaluate(async (pre) => {
      const panel = pre.closest(".shader-panel");
      await Promise.all(panel.getAnimations({ subtree: true }).map((animation) => animation.finished));
      const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      const luminance = (...layers) => {
        for (const color of layers) {
          ctx.fillStyle = color;
          ctx.fillRect(0, 0, 1, 1);
        }
        const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data, (byte) => {
          const v = byte / 255;
          return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      // Check the translucent layers against the least favorable shader frame.
      const bg = luminance(
        document.documentElement.classList.contains("theme-light") ? "black" : "white",
        getComputedStyle(panel.closest("#source")).backgroundColor,
        getComputedStyle(panel).backgroundColor,
      );
      return ["keyword", "type", "number", "comment"].map((kind) => {
        const color = getComputedStyle(pre.querySelector(".hljs-" + kind)).color;
        const fg = luminance(color);
        return { kind, color, contrast: (Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05) };
      });
    });
    for (const { kind, contrast } of colors) assert.ok(contrast >= 4.5, `${theme} ${kind}: ${contrast}`);
    assert.equal(new Set(colors.map((entry) => entry.color)).size, 4);
    palettes.add(colors[0].color);
    assert.equal(await page.locator("#shader-code").getAttribute("data-expanded"), "true");
  }
  assert.equal(palettes.size, themes.length);
  await page.getByRole("dialog").getByText("Dark", { exact: true }).click();
  await page.locator("[data-canvasui-content]").waitFor({ state: "detached" });
  assert.equal((await page.locator("#source").boundingBox()).y, position);
  assert.ok(await player.evaluate((canvas, first) => canvas === first, original));
  await page.keyboard.press("Escape");
  const title = await page.locator("#source-title").boundingBox();
  assert.ok(title.y >= (await page.locator(".site-head").boundingBox()).height && title.y < 700);
});

test("a themed mobile source link lands below the header and the footer returns to the shader", async (t) => {
  const page = await open(t, "/shaders", 390, 825, "no-preference");
  if (!await supportsHtmlInCanvas(page)) return t.skip("HTML-in-canvas is unavailable in this browser");
  await page.context().addCookies([{ name: "theme", value: "night", url: base.href }]);
  await page.goto(local(shaderPath + "#source").href);
  const capture = page.locator("[data-canvasui-content]");
  await capture.locator("#shader-code").waitFor();
  await page.waitForFunction(() => {
    const top = document.querySelector("#source").getBoundingClientRect().top;
    return Math.abs(top - document.querySelector(".site-head").getBoundingClientRect().bottom) <= 2;
  });
  const footer = capture.locator(".site-footer");
  await footer.evaluate((el) => el.scrollIntoView({ block: "end", behavior: "instant" }));
  await footer.getByRole("link", { name: /Back to top/ }).click();
  await page.waitForFunction(() => document.querySelector("[data-canvasui-content]").scrollTop === 0);
  assert.ok(await capture.getByRole("link", { name: "View code" }).isVisible());
});

test("themed shader recording downloads playable video and releases its tracks", async (t) => {
  const page = await open(t, shaderPath, 808, 600);
  await page.getByLabel("Change theme").click();
  await page.getByRole("button", { name: "Night", exact: true }).click();
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => document.querySelector("#shader [data-canvasui-clear] canvas")
    && !document.querySelector("#shader [data-canvasui-clear] > i"));
  await page.evaluate(() => {
    const capture = HTMLCanvasElement.prototype.captureStream;
    HTMLCanvasElement.prototype.captureStream = function (...args) {
      if (!this.closest("#shader [data-canvasui-clear]")) throw new Error("Recording the page instead of the shader");
      window.stream = capture.apply(this, args);
      return window.stream;
    };
  });
  const record = page.getByRole("button", { name: "Record", exact: true });
  await record.click();
  await page.waitForFunction(() => window.stream?.active);
  await page.getByLabel("Change theme").click();
  await page.getByRole("button", { name: "Matrix", exact: true }).click();
  await page.keyboard.press("Escape");
  assert.equal(await page.evaluate(() => window.stream.active), true);
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save recording" }).click();
  const file = await pending;
  assert.match(file.suggestedFilename(), /^genuary-2024-13\.(webm|mp4)$/);
  assert.equal(await page.evaluate(() => window.stream.active), false);
  const path = await file.path();
  await page.route("**/capture-test", (r) => r.fulfill({ path, contentType: file.suggestedFilename().endsWith(".mp4") ? "video/mp4" : "video/webm" }));
  const dimensions = await page.evaluate(async () => {
    const video = document.createElement("video");
    video.muted = true;
    video.src = "/capture-test";
    await video.play();
    video.pause();
    return [video.videoWidth, video.videoHeight];
  });
  assert.deepEqual(dimensions, await page.locator("#shader [data-canvasui-clear] canvas").evaluate((el) => [el.width, el.height]));
  await page.evaluate(() => { window.capture = HTMLCanvasElement.prototype.captureStream; HTMLCanvasElement.prototype.captureStream = undefined; });
  await record.click();
  await page.getByText("This browser doesn’t support canvas recording.").waitFor();
  await page.evaluate(() => { HTMLCanvasElement.prototype.captureStream = window.capture; });
  await record.click();
  await page.getByLabel("Change theme").click();
  await page.getByRole("button", { name: "Rain", exact: true }).click();
  await page.keyboard.press("Escape");
  assert.equal(await page.evaluate(() => window.stream.active), true);
  await page.getByRole("link", { name: "More shaders" }).click();
  await page.waitForFunction(() => !window.stream.active);
});

test("Cast sends the chosen shader to the receiver and recovers from cancellation", async (t) => {
  const page = await open(t, "/");
  // Exercise the real UI and receiver routing without contacting a physical device.
  await page.route("https://www.gstatic.com/cv/**", (route) => route.fulfill({
    contentType: "text/javascript",
    body: `
      window.chrome.cast = {
        AutoJoinPolicy: { ORIGIN_SCOPED: "origin" },
        media: {
          MediaInfo: class { constructor(contentId) { this.contentId = contentId; } },
          LoadRequest: class { constructor(media) { this.media = media; } },
        },
      };
      let connected = false;
      let attempts = 0;
      const session = {
        getSessionObj: () => ({ namespaces: window.legacy ? [] : [{ name: "urn:x-cast:com.frady.steven" }] }),
        sendMessage: async (namespace, data) => {
          if (window.rejectMessage) return "channel_error";
          window.sent = { namespace, data };
        },
        loadMedia: async (request) => { window.sentMedia = request.media.contentId; },
      };
      const context = {
        setOptions() {},
        getCurrentSession: () => connected ? session : null,
        requestSession: async () => {
          if (!attempts++) throw "cancel";
          connected = true;
        },
      };
      window.cast = { framework: { CastContext: { getInstance: () => context } } };
      window.__onGCastApiAvailable?.(true);
    `,
  }));
  await page.goto(local(shaderPath).href);
  const button = page.getByRole("button", { name: "Cast to Chromecast" });
  await button.click();
  await button.click();
  await page.getByText("Shader sent to Chromecast.").waitFor();
  const message = await page.evaluate(() => window.sent);
  assert.equal(message.data.path, "genuary/2024/13");
  await page.evaluate(() => { window.rejectMessage = true; });
  await button.click();
  await page.getByText("Couldn’t cast this shader. Try connecting again.").waitFor();
  await page.evaluate(() => { window.legacy = true; });
  await button.click();
  await page.getByText("Shader sent to Chromecast.").waitFor();
  assert.equal(await page.evaluate(() => window.sentMedia), "shader/genuary/2024/13");
  await page.route("https://www.gstatic.com/cast/**", (route) => route.fulfill({
    contentType: "text/javascript",
    body: `
      window.cast = { framework: {
        messages: { MessageType: { LOAD: "LOAD" } },
        CastReceiverContext: { getInstance: () => ({
          addCustomMessageListener: (ns, callback) => { window[ns] = callback; },
          getPlayerManager: () => ({ setMessageInterceptor: (_, callback) => { window.legacyLoad = callback; } }),
          start() { window.receiverReady = true; },
        }) },
      } };
    `,
  }));
  await page.goto(local("/cast").href);
  await page.waitForFunction(() => window.receiverReady);
  await page.evaluate(({ namespace, data }) => window[namespace]({ data }), message);
  await page.waitForURL("**/cast/shader/genuary/2024/13");
  await page.locator("canvas").first().waitFor();
  await page.evaluate(() => window.legacyLoad({ media: { contentId: "shader/genuary/2025/10" } }));
  await page.waitForURL("**/cast/shader/genuary/2025/10");
});

test("project filters can be shared, cleared and followed on a phone", async (t) => {
  const page = await open(t, "/work", 360, 740);
  const links = page.locator("main li a");
  await page.getByRole("button", { name: "Installations" }).click();
  const search = page.getByRole("searchbox");
  await search.fill("spin");
  await page.waitForURL(/q=spin/, { waitUntil: "commit" });
  await page.reload();
  assert.equal(await links.count(), 1);
  assert.match(await links.innerText(), /Spin to Win/);
  await search.fill("no such project");
  await page.getByText("Clear filters").click();
  await page.waitForFunction(() => document.querySelectorAll("main li a").length >= 23);
  assert.deepEqual(
    await links.evaluateAll((rows) => rows.slice(2, 4).map((row) => row.pathname)),
    ["/work/wanderseat", "/work/brainwave"],
  );
  await links.filter({ hasText: "Brainwave" }).click();
  await page.waitForURL("**/work/brainwave", { waitUntil: "commit" });
  await page.getByRole("heading", { name: "Brainwave Broadcasting" }).waitFor();
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  assert.ok(fits);
});

test("project demos play on demand and stills open at full resolution", async (t) => {
  const page = await open(t, "/work/wanderseat");
  for (const slug of ["wanderseat", "brainwave"]) {
    if (slug === "brainwave") await page.goto(local("/work/brainwave").href);
    const video = page.locator(".case-media video");
    assert.equal(await video.getAttribute("poster"), `/projects/${slug}.webp`);
    assert.equal(await video.evaluate((el) => el.paused), true);
    await video.evaluate((el) => {
      el.muted = true;
      return el.play();
    });
    await page.waitForFunction(() => document.querySelector(".case-media video").currentTime > 0);
    await video.evaluate((el) => el.pause());
    if (slug === "brainwave") {
      const { seconds, ratio, player } = await video.evaluate((el) => ({
        seconds: el.duration,
        ratio: el.videoWidth / el.videoHeight,
        player: el.clientWidth / el.clientHeight,
      }));
      assert.ok(seconds > 22 && seconds < 23);
      assert.equal(ratio, 16 / 9);
      assert.ok(Math.abs(player - ratio) < 0.02);
    }
  }
  await page.goto(local("/work/slowjam-stream").href);
  const still = page.getByRole("img", { name: /SlowJam Stream’s control panel/ });
  await still.evaluate((el) => el.decode());
  const link = page.getByRole("link", { name: "View full size" });
  assert.equal(await link.getAttribute("href"), "/projects/slowjam-stream.webp");
});

test("profile export matches the site and the copy action handles denied access", async (t) => {
  const page = await open(t, "/");
  const image = await page.locator('meta[property="og:image"]').getAttribute("content");
  const preview = await fetch(local(new URL(image).pathname));
  assert.equal(preview.headers.get("content-type")?.split(";")[0], "image/png");
  assert.equal(preview.status, 200);
  const body = await fetch(local("/llms.txt")).then((res) => res.text());
  // Keep the system clipboard out of the test.
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text) => {
          window.copied = text;
        },
      },
    });
  });
  const copy = page.getByRole("button", { name: "Copy profile for AI" });
  await copy.click();
  await page.getByText("Profile copied").waitFor();
  assert.equal(await page.evaluate(() => window.copied), body);
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: null }));
  await copy.click();
  await page.getByRole("link", { name: /Open profile to copy/ }).waitFor();
});

test("primary routes resolve, including the original tools and shader gallery", async () => {
  for (const path of [
    "/",
    "/work",
    "/uses",
    "/colophon",
    "/shaders",
    "/shaders/genuary/2024/6",
    "/tools",
    "/tools/text",
  ]) {
    const res = await fetch(local(path));
    assert.equal(res.status, 200, path);
    assert.match(await res.text(), /<main/, path);
  }
});

test("tools can be saved, filtered and opened at a specific conversion", async (t) => {
  const page = await open(t, "/tools");
  const directory = page.locator(".tool-open");
  const count = await directory.count();
  assert.ok(count >= 30);
  await page.getByRole("button", { name: "Save Image converter" }).click();
  await page.getByRole("button", { name: /^Saved/ }).click();
  await page.getByRole("button", { name: "List view" }).click();
  await page.reload();
  await page.locator(".tool-list .tool-open").waitFor();
  assert.equal(await directory.count(), 1);
  assert.equal(await directory.getAttribute("href"), "/tools/convert");
  await page.getByRole("button", { name: "All tools" }).click();
  await page.keyboard.press("/");
  const search = page.getByRole("searchbox", { name: "Search tools" });
  assert.ok(await search.evaluate((input) => document.activeElement === input));
  await search.fill("png to webp");
  await page.waitForURL(/q=png/, { waitUntil: "commit" });
  await search.press("Enter");
  await page.waitForURL("**/tools/convert/png-to-webp", { waitUntil: "commit" });
  const button = page.getByRole("button", { name: "Save Image converter" });
  await page.locator(".tool-save[aria-pressed=true]").waitFor();
  await button.click();
  await page.goBack();
  await search.fill("unknown-tool-name-0000");
  await page.getByRole("button", { name: "Show all tools" }).click();
  await page.waitForFunction((n) => document.querySelectorAll(".tool-open").length === n, count);
});

test("switching tools, editing JSON and copying with limited permissions", async (t) => {
  const page = await open(t, "/tools", 375, 800);
  await page.getByRole("combobox", { name: "Filter tools" }).selectOption("text");
  await page.getByRole("link", { name: /Encode, decode/ }).click();
  const input = page.getByRole("textbox", { name: "Input", exact: true });
  await input.fill('{"level":42}');
  await page.locator(".tool-panel").last().getByText("42", { exact: true }).waitFor();
  await page.getByLabel("Transform").selectOption("json-minify");
  await page.waitForURL("**/tools/text/json-minify", { waitUntil: "commit" });
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await page.getByRole("button", { name: "Copy", exact: true }).click();
  const fallback = page.getByRole("dialog", { name: "Copy manually" });
  assert.equal(await fallback.getByLabel("Text to copy").inputValue(), '{"level":42}');
  await fallback.getByRole("button", { name: "Done" }).click();
  await page.getByLabel("Switch tool").selectOption("/tools/word-counter");
  await page.getByLabel("Text to count").fill("one two three");
  assert.equal(await page.locator(".tool-metrics dd").first().textContent(), "3");
});

test("tool previews, name suggestions and the GLSL reference work on mobile", async (t) => {
  const page = await open(t, "/tools/app-name-generator", 340, 770);
  await page.getByLabel("Keywords").fill("studio");
  const suggestion = page.locator(".tool-suggestion span").first();
  const first = await suggestion.innerText();
  assert.match(first, /^Studio/);
  await page.getByRole("button", { name: "More names" }).click();
  assert.notEqual(await suggestion.innerText(), first);
  await page.getByLabel("Switch tool").selectOption("/tools/shader-fn-lib");
  await page.getByLabel("Search functions").fill("smoothstep");
  assert.equal(await page.locator(".function-grid h2").innerText(), "smoothstep()");
  await page.getByLabel("Switch tool").selectOption("/tools/palette");
  await page.getByLabel("Red Phase value").fill("0.64");
  assert.equal(await page.getByRole("slider", { name: "Red Phase" }).inputValue(), "0.64");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});

test("the image converter accepts a PNG and returns a WebP", async (t) => {
  if (!["127.0.0.1", "localhost"].includes(base.hostname)) {
    return t.skip("Only submit test files to a loopback server");
  }
  const page = await open(t, "/tools/convert/png-to-webp");
  await page.getByLabel("Choose an image").setInputFiles("public/portrait.png");
  const response = page.waitForResponse((res) => res.url().endsWith("/api/convert/to/webp"));
  await page.getByRole("button", { name: "Convert & Download" }).click();
  const result = await response;
  assert.equal(result.status(), 200);
  assert.equal(result.headers()["content-type"], "image/webp");
});
