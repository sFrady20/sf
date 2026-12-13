import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { chromium } from "playwright-core";

const base = new URL(process.env.PORTFOLIO_URL ?? "http://127.0.0.1:3260");
const local = (path) => new URL(path, base);
let browser;

before(async () => {
  browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL ?? "chrome",
    headless: true,
  });
});
after(async () => browser?.close());

async function open(t, path, width = 1280, height = 800) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce" });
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

test("featured work, gallery controls, theme switching and command search", async (t) => {
  const page = await open(t, "/");
  const main = page.getByRole("main");
  assert.equal(await main.locator("canvas,video[autoplay]").count(), 0);
  assert.deepEqual(
    await main.locator("#work .feature").evaluateAll((links) => links.map((link) => link.pathname)),
    ["/work/linq", "/work/dealerrev", "/work/wanderseat"],
  );
  await page.getByLabel("Next shader").click();
  await main.getByRole("link", { name: /^VHS$/i }).waitFor();
  await page.getByLabel("Previous shader").click();
  await main.getByRole("link", { name: /Screensaver/i }).waitFor();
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
  for (const name of ["Alien", "Gold", "Matrix", "Night", "Rain"]) {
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
  await page.getByRole("button", { name: "Custom", exact: true }).click();
  await page.getByText("Light", { exact: true }).click();
  await page.waitForFunction(() => document.documentElement.classList.contains("theme-custom"));
  const custom = await accents();
  assert.equal(custom.dot, custom.primary);
  await page.getByText("Dark", { exact: true }).click();
  await page.waitForFunction(() => getComputedStyle(document.documentElement).colorScheme === "dark");
  const dark = await accents();
  assert.equal(dark.dot, custom.primary);
  await page.reload();
  assert.deepEqual(await accents(), dark);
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
