import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--use-angle=swiftshader",
  ],
});
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 250 } });
  p.on("pageerror", console.error);
  await p.goto("http://localhost:3111/?capture");
  await p.waitForFunction(() => window.test, null, { timeout: 240000 });
  const check = await p.evaluate(() => {
    const { registry, homes, cam, stream } = test;
    const rooms = homes.map((b) => {
      cam.position.set(b.x, 3.5, b.z);
      stream(cam, 1);
      return {
        id: b.id,
        hinges: registry.filter((t) => t.building === b.id).length,
        batches: b.contents.length,
        instances: b.contents.reduce((a, t) => a + t.count, 0),
      };
    });
    cam.position.set(0, 600, 0);
    stream(cam, 1);
    return {
      registry,
      rooms,
      remaining: homes.filter((b) => b.contents).length,
    };
  });
  fs.writeFileSync("components.json", JSON.stringify(check, null, 2));
  console.log(
    check.rooms.length,
    check.rooms[0],
    check.registry.length,
    check.remaining,
  );
  assert.equal(check.remaining, 0);
  assert.equal(new Set(check.registry.map((t) => t.persistentID)).size, 252);
  assert(check.rooms.every((t) => t.hinges === 7 && t.instances >= 20));
} finally {
  await browser.close();
}
