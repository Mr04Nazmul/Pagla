import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--use-angle=swiftshader",
  ],
});
const p = await browser.newPage({ viewport: { width: 600, height: 400 } });
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
await p.goto((process.env.URL || "http://localhost:3000") + "/");
await p.waitForFunction(() => window.framesDone >= 2, null, {
  timeout: 180000,
});
console.log(
  "normal page",
  await p.evaluate(() => [
    framesDone,
    document.querySelector("nav .active").title,
    document.querySelector("#readout").textContent,
  ]),
);
assert.equal(await p.locator("#loading").count(), 0);
await p.evaluate(() => document.querySelector("button[title=Drone]").click());
await p.waitForFunction(
  () => parseInt(document.querySelector("#readout span").textContent) > 14,
  null,
  { timeout: 180000 },
);
assert.deepEqual(errors, []);
console.log("normal page transition passed");
await browser.close();
