import { chromium } from "playwright";
import fs from "node:fs";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--use-angle=swiftshader",
  ],
});
const mobile = !!process.env.MOBILE;
const p = await browser.newPage({
  viewport: mobile
    ? { width: 390, height: 844 }
    : {
        width: Number(process.env.W) || 960,
        height: Number(process.env.H) || 600,
      },
  hasTouch: mobile,
  isMobile: mobile,
});
p.on("pageerror", (e) => console.log(e));
p.on("console", (m) => {
  if (m.type() === "error") console.log(m.text().slice(0, 1500));
});
let start = Date.now();
await p.goto((process.env.URL || "http://localhost:3000") + "/?capture");
await p.waitForFunction(() => window.framesDone >= 1, null, {
  timeout: 180000,
});
async function shot(n) {
  await p.screenshot({
    path: "captures/" + n + ".jpg",
    quality: 94,
    timeout: 180000,
  });
  console.log(n, (Date.now() - start) / 1000);
  start = Date.now();
}
await fs.promises.mkdir("captures", { recursive: true });
await shot(mobile ? "mobile" : "Bazaar");
if (mobile) {
  await p.getByTitle("Time and weather").tap();
  await p.getByTitle("Rain", { exact: true }).tap();
  await p.getByTitle("Map", { exact: true }).tap();
  console.log(
    "mobile",
    await p.evaluate(() => [
      document.querySelector("nav .active").title,
      document.querySelector("#tools span").textContent,
      document.documentElement.scrollWidth,
    ]),
  );
} else
  for (let mode of process.argv.slice(2)) {
    let ms = await p.evaluate((n) => {
      let { draw, select, climate, cam } = window.test;
      select(n === "Night" ? "Free" : n, true);
      if (n === "Night") climate("Night");
      let t = performance.now();
      draw(t);
      let gl = document.querySelector("canvas").getContext("webgl2");
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      return performance.now() - t;
    }, mode);
    console.log("frame ms", ms);
    await shot(mode);
  }
await browser.close();
