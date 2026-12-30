const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const css = readFileSync(join(__dirname, "../style.css"), "utf8");

function color(token) {
  const match = css.match(new RegExp(`--${token}:\\s*(#[0-9a-f]{6})\\s*;`, "i"));
  assert.ok(match, `Missing color token: ${token}`);
  return match[1];
}

function luminance(hex) {
  const channels = hex.slice(1).match(/../g).map((channel) => {
    const value = parseInt(channel, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

function contrast(foreground, background) {
  const first = luminance(color(foreground));
  const second = luminance(color(background));
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

test("text color tokens meet 4.5:1 contrast against their intended backgrounds", () => {
  const pairs = [
    ["clr-gray-950", "clr-white"],
    ["clr-gray-700", "clr-white"],
    ["clr-gray-500", "clr-white"],
    ["clr-white", "clr-green-500"],
    ["clr-white", "clr-green-700"],
    ["clr-white", "clr-blue-500"],
    ["clr-white", "clr-blue-700"],
    ["clr-gray-700", "clr-gray-50"],
    ["clr-green-700", "clr-gray-50"],
    ["clr-attribution", "clr-gray-50"],
    ["clr-attribution-link", "clr-gray-50"],
    ["clr-attribution-hover", "clr-gray-50"],
  ];
  for (const [foreground, background] of pairs) {
    const ratio = contrast(foreground, background);
    assert.ok(ratio >= 4.5, `${foreground} on ${background}: ${ratio.toFixed(2)}:1`);
  }
});

test("keyboard focus outline has at least 3:1 contrast against page backgrounds", () => {
  for (const background of ["clr-white", "clr-gray-50"]) {
    assert.ok(contrast("clr-gray-700", background) >= 3);
  }
});
