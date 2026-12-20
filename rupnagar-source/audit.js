import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
let browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--use-angle=swiftshader",
  ],
});
try {
  let p = await browser.newPage({ viewport: { width: 1710, height: 1200 } });
  p.on("pageerror", console.error);
  p.on("console", (m) => {
    if (m.type() === "error") console.error(m.text().slice(0, 500));
  });
  await p.goto((process.env.URL || "http://localhost:3110/") + "?survey");
  await p.waitForFunction(() => window.measurement, null, { timeout: 540000 });
  let report = await p.evaluate(() => window.measurement);
  await p.screenshot({ path: "survey.png", timeout: 480000 });
  fs.writeFileSync("geometry.json", JSON.stringify(report, null, 2));
  let { tiles, area, rect, surface, pavement } = report;
  console.log(tiles.length, area, rect, surface, report.scalePixels);
  assert.deepEqual(rect, [-500, -500, 500, 500]);
  assert.deepEqual(surface, rect);
  assert.deepEqual(report.meshBounds, rect);
  assert(Math.abs(area - 1e6) < 0.00001);
  for (let [i, [a, b, c, d]] of tiles.entries())
    for (let [x, y, u, v] of tiles.slice(i + 1))
      assert(a >= u || b >= v || c <= x || d <= y);
  assert(pavement.every((t) => t.every((a) => Math.abs(a) <= 500)));
} finally {
  await browser.close();
}
