import { chromium } from "playwright";
import assert from "node:assert/strict";
let browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--use-angle=swiftshader",
  ],
});
let page = await browser.newPage({ viewport: { width: 480, height: 270 } });
page.on("pageerror", (e) => console.error(e));
await page.goto((process.env.URL || "http://localhost:3000") + "/?capture");
await page.waitForFunction(() => window.test, null, { timeout: 480000 });
if (!process.env.INPUT_ONLY)
  console.log(
    await page.evaluate(() => {
      let gl = document.querySelector("canvas").getContext("webgl2");
      let gpu = gl.getParameter(
        gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL,
      );
      let { draw } = test;
      function frame() {
        let t = performance.now();
        draw(t);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
        return performance.now() - t;
      }
      frame();
      let ms = Array.from({ length: 3 }, frame);
      return { gpu, ms, fps: 3000 / ms.reduce((a, b) => a + b) };
    }),
  );
console.log(
  "drag targets",
  await page.evaluate(() =>
    [125, 220].map((y) => document.elementFromPoint(245, y)?.tagName),
  ),
);
let before = await page.evaluate(() => test.cam.rotation.y);
await page.mouse.move(245, 125);
await page.mouse.down();
await page.mouse.move(325, 145);
await page.mouse.up();
assert.notEqual(before, await page.evaluate(() => test.cam.rotation.y));
await page.keyboard.down("w");
let distance = await page.evaluate(() => {
  let p = test.cam.position.clone();
  test.draw(performance.now() + 180);
  return p.distanceTo(test.cam.position);
});
assert(distance > 0);
await page.keyboard.up("w");
console.log("look and keyboard travel passed");
await browser.close();
