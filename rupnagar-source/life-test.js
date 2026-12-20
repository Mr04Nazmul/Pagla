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
        pos: [-23.1, 2.25, 90.35],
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
  await p.screenshot({
    path: dir + "/entry.jpg",
    quality: 94,
    timeout: 180000,
  });
  await p.evaluate(() => test.draw(performance.now()));
  await p.screenshot({ path: dir + "/store.jpg" });
  const tap = async (k) =>
    p
      .locator('[data-k="' + k + '"]')
      .first()
      .tap({ timeout: 4000 });
  for (let k of ["shop", "life:ask-6", "life:take-6"]) {
    await tap(k);
    console.log(k, await p.locator(".panel").innerText());
  }
  await p.screenshot({ path: dir + "/buy.jpg" });
  for (let k of [
    "life:pack",
    "life:use-6",
    "life:list",
    "life:ask-0",
    "life:take-0",
    "life:pack",
    "life:store",
    "life:hold-0",
    "close",
  ])
    await tap(k);
  console.log(
    await p.evaluate(() => JSON.parse(localStorage["amar.motion.1"]).market),
  );
  console.log(
    await p.evaluate(() => {
      const { s, c } = test.game;
      return c.life.stalls.map((b) => {
        s.p.copy(b.g.position);
        let text;
        c.life.menu("list", (title, h) => (text = h));
        return [b.name, text.includes("life:ask-")];
      });
    }),
  );
  await p.evaluate(() => {
    const { s, c } = test.game;
    s.p.copy(c.life.stalls[0].g.position);
    s.p.y = 2.23;
    c.openShop("list");
  });
  for (const id of [0, 1, 2, 170, 171, 4, 172, 173, 5, 174]) {
    await p.evaluate((i) => test.game.c.openShop("ask-" + i), id);
    await p
      .locator("#packView canvas")
      .screenshot({ path: dir + "/pack" + id + ".png", timeout: 60000 });
  }
  console.log(
    "interior checks",
    await p.evaluate(() => {
      const { s, c } = test.game,
        results = [];
      for (let b of c.life.stalls) {
        s.p.copy(b.g.position);
        s.p.y = 2.23;
        if (c.life.near() !== b) throw Error("no interior " + b.i);
        for (let item of b.items) {
          const a = item.geometry;
          a.computeBoundingBox();
          const M = item.matrixWorld.clone(),
            box = a.boundingBox.clone();
          for (let j = 0; j < item.count; j++) {
            item.getMatrixAt(j, M);
            box.copy(a.boundingBox).applyMatrix4(M);
            if (
              box.max.z > (b.i ? 3.6 : 2.1) ||
              box.min.z < (b.branch ? -4.7 : b.i ? -3.25 : -2.22) ||
              Math.max(Math.abs(box.max.x), Math.abs(box.min.x)) >
                (b.branch ? 2.89 : b.i ? 3.1 : 2.62)
            )
              throw Error(
                "outside " +
                  b.name +
                  " " +
                  item.userData.id +
                  " " +
                  JSON.stringify(box),
              );
          }
        }
        s.p.copy(b.g.localToWorld(s.p.set(0, 0.22, 4.9)));
        const before = JSON.stringify([s.money, s.market.owned]);
        c.life.menu("take-" + b.goods[0].id, () => {});
        if (
          JSON.stringify([s.money, s.market.owned]) !== before ||
          c.life.near()
        )
          throw Error("outside purchase");
        s.p.copy(b.g.position);
        s.p.y = 2.23;
        const id = b.goods[0].id,
          prev = s.market.owned[id] || 0,
          money = s.money,
          rep = s.market.rep,
          fine = s.market.fine;
        c.life.menu("take-" + id, () => {});
        if (
          s.market.owned[id] !== prev + 1 ||
          s.money !== money ||
          s.market.rep !== rep ||
          s.market.fine !== fine
        )
          throw Error("take failed " + b.serial);
        results.push(b.serial);
      }
      return results;
    }),
  );
} finally {
  await b.close();
}
