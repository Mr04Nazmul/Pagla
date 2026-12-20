import { chromium } from "playwright";
import fs from "node:fs";
const mobile = !!process.env.MOBILE;
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--use-angle=swiftshader",
  ],
});
const p = await browser.newPage({
  viewport: mobile ? { width: 390, height: 844 } : { width: 960, height: 540 },
  hasTouch: mobile,
  isMobile: mobile,
});
const out = "review/" + (process.env.ROUND || "test");
fs.mkdirSync(out, { recursive: true });
p.on("pageerror", (e) => console.log(e));
p.on("console", (m) => {
  if (m.type() === "error") console.log(m.text().slice(0, 1200));
});
const t = Date.now();
await p.goto((process.env.URL || "http://localhost:3107") + "/?capture");
await p.waitForFunction(() => window.test && window.framesDone > 0, null, {
  timeout: 480000,
});
async function snap(name) {
  await p.screenshot({
    path: out + "/" + name + ".jpg",
    quality: 94,
    timeout: 480000,
  });
  console.log(name, Date.now() - t);
}
await snap(mobile ? "mobile" : "Bedroom");
if (mobile) {
  await p.getByTitle("Places", { exact: true }).tap();
  await p.getByTitle("Grocery shop", { exact: true }).tap();
  console.log(
    "width",
    await p.evaluate(() => document.documentElement.scrollWidth),
  );
}
for (let v of process.argv.slice(2)) {
  console.log(
    await p.evaluate((v) => {
      let { renderer, draw, select, climate } = test;
      select(v, true);
      climate(v === "Courtyard" || v === "River bend" ? "Sunset" : "Daylight");
      let gl = renderer.getContext(),
        t = performance.now();
      draw(t);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      return {
        ms: performance.now() - t,
        ...renderer.info.memory,
        renderer: gl.getParameter(
          gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL,
        ),
      };
    }, v),
  );
  await snap(v);
}
await browser.close();
