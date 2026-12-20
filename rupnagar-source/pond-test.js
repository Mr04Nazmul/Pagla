import { chromium } from "playwright";
import fs from "node:fs";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--use-angle=swiftshader",
  ],
});
const dir = "proof/" + (process.env.RUN || "one");
fs.mkdirSync(dir, { recursive: true });
try {
  const p = await b.newPage({
    viewport: { width: 1024, height: 576 },
    isMobile: true,
    hasTouch: true,
  });
  p.on("pageerror", (e) => console.log("error", e));
  p.on("console", (m) => {
    if (["error", "warning"].includes(m.type()))
      console.log(m.text().slice(0, 750));
  });
  p.on("response", (r) => {
    if (r.status() >= 400) console.log("HTTP", r.url());
  });
  await p.addInitScript(
    () =>
      (localStorage["amar.motion.1"] = JSON.stringify({
        pos: [-2, 1.3, -74.5],
        angle: 3.14,
        yaw: 0,
        pitch: 0.19,
        first: true,
      })),
  );
  await p.goto(
    (process.env.URL || "http://127.0.0.1:3000/") +
      "?play&capture&transport=roadster&villageSave=1",
  );
  await p.waitForFunction(
    () => window.test?.game || document.body.innerText.includes("failed"),
    null,
    { timeout: 180000 },
  );
  console.log(
    "ready",
    await p.evaluate(() => {
      const { s, man, ph } = test.game;
      return [
        s.p,
        Object.keys(man.bones).slice(0, 15),
        ph.world.colliders.len(),
      ];
    }),
  );
  await p.waitForFunction(() => window.framesDone, null, { timeout: 180000 });
  console.log(
    await p.evaluate(() => {
      const { s, c, ph } = test.game;
      const btn = [...document.querySelectorAll("button")].find(
        (a) => a.textContent === "মাছ ধরুন",
      );
      if (!btn) throw Error("no rod");
      for (let z = -81; z < -62; z += 0.25) {
        s.p.set(-2, 1, z);
        c.life.update(0.02);
        if (btn.style.display === "flex") {
          btn.click();
          c.life.update(0.02);
          if (btn.textContent === "ছিপ তুলুন") break;
        }
      }
      const start = s.p.toArray();
      for (let j = 0; j < 190; j++) {
        s.t += 0.1;
        c.life.update(0.1);
        if (btn.textContent === "এখন টানুন!") {
          btn.click();
          break;
        }
      }
      const result = [
        start,
        btn.textContent,
        s.market.held,
        s.market.owned,
        s.message,
      ];
      s.p.set(-2, 2.25, -70.5);
      s.yaw = 0;
      s.pitch = 0.21;
      ph.place();
      test.draw(performance.now());
      return result;
    }),
  );
  await p.screenshot({ path: dir + "/ducks.jpg", timeout: 120000 });
} finally {
  await b.close();
}
