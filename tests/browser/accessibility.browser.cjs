const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");
const axe = require("axe-core");

const url = pathToFileURL(join(__dirname, "../../index.html")).href;
let browser;

before(async () => {
  browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
});

async function open(t, width = 1440, options = {}) {
  const page = await browser.newPage({
    viewport: { width, height: 900 },
    ...options,
  });
  t.after(() => page.close());
  // Make tests deterministic and independent of the Google Fonts network.
  await page.route("https://fonts.googleapis.com/**", (route) => route.abort());
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

async function assertFocused(locator) {
  assert.ok(await locator.evaluate((element) => element === document.activeElement));
  const outline = await locator.evaluate((element) => {
    const style = getComputedStyle(element);
    return { width: parseFloat(style.outlineWidth), style: style.outlineStyle };
  });
  assert.ok(outline.width >= 2);
  assert.notEqual(outline.style, "none");
}

test("keyboard users can skip the hero and reach all controls in reading order", async (t) => {
  const page = await open(t, 375);

  await page.keyboard.press("Tab");
  await assertFocused(page.getByRole("link", { name: "Skip to main content" }));
  await page.keyboard.press("Enter");
  await assertFocused(page.getByRole("main"));

  const controls = [
    page.getByRole("button", { name: "Download for iOS" }).first(),
    page.getByRole("button", { name: "Download for Mac" }).first(),
    page.getByRole("button", { name: "Download for iOS" }).last(),
    page.getByRole("button", { name: "Download for Mac" }).last(),
    ...["FAQs", "Contact Us", "Privacy Policy", "Press Kit", "Install Guide"].map(
      (name) => page.getByRole("link", { name, exact: true }),
    ),
    ...["Facebook", "Twitter", "Instagram"].map(
      (name) => page.getByRole("link", { name: `Follow us on ${name}` }),
    ),
    page.getByRole("link", { name: "@Yehuda Hason" }),
  ];

  for (const control of controls) {
    await page.keyboard.press("Tab");
    await assertFocused(control);
  }

  await page.keyboard.press("Shift+Tab");
  await assertFocused(controls.at(-2));
});

test("demo placeholders are announced as unavailable and do not navigate", async (t) => {
  const page = await open(t);
  const placeholders = page.locator('[aria-disabled="true"]');
  assert.equal(await placeholders.count(), 12);

  for (const control of await placeholders.all()) {
    assert.ok(await control.isDisabled());
    assert.equal(await control.getAttribute("href"), null);
    await control.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Space");
    assert.equal(page.url(), url);
    assert.ok(await control.evaluate((element) => element === document.activeElement));
  }

  const attribution = page.getByRole("link", { name: "@Yehuda Hason" });
  assert.equal(await attribution.getAttribute("href"),
    "https://www.frontendmentor.io/profile/yehudahason");
  assert.ok(await attribution.isEnabled());
});

test("headings, landmarks, and image alternatives expose meaningful screen reader structure", async (t) => {
  const page = await open(t);

  assert.equal(await page.getByRole("banner").count(), 1);
  assert.equal(await page.getByRole("main").count(), 1);
  assert.equal(await page.getByRole("contentinfo").count(), 1);
  assert.equal(await page.getByRole("navigation", { name: "Footer" }).count(), 1);
  assert.equal(await page.getByRole("navigation", { name: "Social media" }).count(), 1);
  assert.equal(await page.getByRole("region", { name: "Companies using Clipboard" }).count(), 1);

  const headings = await page.locator("h1, h2, h3").evaluateAll((elements) =>
    elements.map((element) => element.tagName));
  assert.deepEqual(headings, [
    "H1", "H2", "H3", "H3", "H3", "H2", "H2", "H3", "H3", "H3", "H2",
  ]);

  for (const company of ["Google", "IBM", "Microsoft", "HP", "Vector Graphics"]) {
    assert.equal(await page.getByRole("img", { name: company, exact: true }).count(), 1);
  }
  assert.equal(await page.locator('.workflow-feature img[alt=""]').count(), 3);
  assert.equal(await page.locator("img:not([alt])").count(), 0);
});

test("the responsive page fits narrow and wide viewports without missing images", async (t) => {
  const page = await open(t);
  for (const width of [320, 375, 415, 416, 767, 768, 1087, 1088, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(await page.evaluate(() =>
      document.documentElement.scrollWidth <= innerWidth), `overflow at ${width}px`);
    assert.ok(await page.evaluate(() =>
      [...document.images].every((image) => image.complete && image.naturalWidth > 0)));
    assert.ok(await page.locator("main").evaluate((element) => element.getBoundingClientRect().width <= 1440));
  }
});

test("text resizing and custom text spacing preserve the mobile layout", async (t) => {
  const page = await open(t, 320);
  await page.addStyleTag({ content: `
    html { font-size: 125%; }
    * { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
    p { margin-bottom: 2em !important; }
  ` });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

  const attribution = await page.locator(".attribution").boundingBox();
  const footerContent = await page.locator(".footer-content").boundingBox();
  assert.ok(attribution.y >= footerContent.y + footerContent.height - 1);
});

test("forced colors and reduced motion retain visible keyboard focus", async (t) => {
  const page = await open(t, 375, { forcedColors: "active", reducedMotion: "reduce" });
  await page.keyboard.press("Tab");
  await assertFocused(page.getByRole("link", { name: "Skip to main content" }));
  const social = page.getByRole("link", { name: "Follow us on Facebook" });
  await social.focus();
  await assertFocused(social);
  assert.equal(await social.locator("img").evaluate((element) => getComputedStyle(element).forcedColorAdjust), "none");
  assert.equal(await page.locator(".attribution a").evaluate((element) =>
    getComputedStyle(element).transitionDuration), "0s");
});

test("axe finds no WCAG A/AA violations on desktop and mobile", async (t) => {
  const page = await open(t);
  for (const width of [1440, 375]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(axe.source);
    const { violations } = await page.evaluate(() => window.axe.run({
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    }));
    assert.deepEqual(violations.map(({ id, nodes }) => ({
      id, targets: nodes.map(({ target }) => target),
    })), [], `axe violations at ${width}px`);
  }
});
