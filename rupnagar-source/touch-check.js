import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--use-angle=swiftshader",
  ],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  const start = Date.now();
  await page.goto(
    (process.env.URL || "http://localhost:3107") + "/?capture&east",
  );
  await page.waitForFunction(() => window.framesDone > 0, null, {
    timeout: 540000,
  });
  fs.mkdirSync("review/rebuild", { recursive: true });
  await page.screenshot({
    path: "review/rebuild/mobile.jpg",
    quality: 93,
    timeout: 480000,
  });
  console.log("initial capture ms", Date.now() - start);
  const tap = (title) => page.getByTitle(title, { exact: true }).tap();
  for (const place of [
    "Grocery shop",
    "Market lane",
    "Mosque",
    "Village aerial",
    "Classroom",
  ]) {
    await tap("Places");
    await tap(place);
    assert(await page.locator("aside").isHidden());
  }
  for (const mode of [
    "World",
    "Cinema",
    "Walk",
    "Map",
    "Orbit",
    "Drone",
    "Free",
  ]) {
    await tap(mode);
    assert.equal(await page.locator("nav .active").getAttribute("title"), mode);
  }
  for (const climate of ["Rain", "Fog", "Night", "Daylight"]) {
    await tap("Time and weather");
    await tap(climate);
  }
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  console.log("touch menus OK", errors);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
