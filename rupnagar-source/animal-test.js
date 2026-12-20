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
        pos: [112, 2.15, 392],
        angle: 3.14,
        yaw: -0.37,
        pitch: 0.26,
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
  await p.waitForFunction(
    () => test.game.c.life.herd.animals.filter((b) => b.body).length >= 3,
    null,
    { timeout: 60000 },
  );
  console.log(
    "herd",
    await p.evaluate(() =>
      test.game.c.life.herd.animals
        .slice(0, 12)
        .map((b) => [b.kind, b.x, b.z, !!b.body]),
    ),
  );
  for (let kind of ["cow", "goat", "hen"]) {
    await p.evaluate((kind) => {
      const { s, ph, c } = test.game,
        b = c.life.herd.animals.find((b) => b.kind === kind);
      s.p.set(
        b.x + (kind === "hen" ? 2.5 : 3.8),
        2.17,
        b.z + (kind === "hen" ? 1.7 : 2.7),
      );
      s.yaw = -0.94;
      s.pitch = 0.17 + (kind === "hen" ? 0.24 : 0);
      ph.place();
      test.draw(performance.now());
    }, kind);
    await p.waitForFunction(
      (k) => test.game.c.life.herd.animals.some((b) => b.kind === k && b.body),
      kind,
      { timeout: 90000 },
    );
    await p.evaluate(() => test.draw(performance.now()));
    await p.screenshot({ path: dir + "/" + kind + ".jpg", timeout: 100000 });
  }
} finally {
  await b.close();
}
