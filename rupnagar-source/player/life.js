import { micro } from "./micro";
import { orchard } from "./orchard";
import { swimming } from "./waterfowl";
import { herds } from "./herds";
import parcels from "../parcels.json";
import { inspectPack } from "./pantry";
import * as T from "three";
import { shops, product } from "./goods";
import { waterLife } from "./wild";
import layout from "../layout.json";
import { time } from "../world";
import { weather } from "../sky";
const all = shops.flatMap((b) => b.goods),
  get = (id) => all.find((p) => p.id === id);
export function life(scene, cam, canvas, s, c, man, bank) {
  const data = (s.market ??= {
    stock: {},
    owned: {},
    rep: 80,
    reports: [],
    held: null,
    fine: 0,
  });
  const stalls = layout.buildings
    .filter((b) => b.id.startsWith("shop"))
    .concat(parcels.sites.filter((b) => b.kind === "shop"))
    .map((b, serial) => {
      const branch = serial >= 17;
      const i = branch
        ? [1, 0, 3, 2, 4, 5, 8, 10, 9, 7, 13, 12, 16, 17][(serial - 17) % 14]
        : serial;
      const g = new T.Group();
      g.position.set(b.x, 2, b.z);
      g.rotation.y = branch ? b.a : (b.rotation * Math.PI) / 180;
      scene.add(g);
      const items = [];
      for (const [j, p] of shops[i].goods.entries()) {
        const count = branch
            ? 1 + Math.floor(60 / shops[i].goods.length)
            : capacity(p.id),
          model = product(p);
        const units = model.children.map((mesh) => {
          const inst = new T.InstancedMesh(mesh.geometry, mesh.material, count);
          inst.userData.id = p.id;
          inst.castShadow = false;
          inst.receiveShadow = true;
          inst.frustumCulled = false;
          g.add(inst);
          items.push(inst);
          return inst;
        });
        for (let k = 0; k < count; k++) {
          let x,
            y,
            z,
            angle = 0,
            scale = 1;
          const size = shops[i].goods.length;
          if (branch) {
            if (k === 0) {
              x = -0.77 + ((j + 0.5) / size - 0.5) * 3.8;
              y = 1.185;
              z = 1.25;
            } else {
              const n = (k - 1) * size + j;
              x = -2.48 + (n % 15) * 0.35;
              z = -4.3;
              y = 0.56 + Math.floor(n / 15) * 0.59;
            }
            scale = p.type === "w" || p.type === "u" ? 0.74 : 0.94;
          } else if (i === 0) {
            if (k === 0 && j < 10) {
              x = -1.81 + j * 0.221;
              y = 1.073;
              z = 1.76;
              scale = 0.78;
            } else {
              const n = j * 14 + k - 1 + (j >= 10 ? 1 : 0);
              if (n < 72) {
                x = -1.55 + (n % 12) * 0.28;
                y = 0.413 + Math.floor(n / 12) * 0.36;
                z = -1.91;
                scale = 0.89;
              } else {
                let q = n - 72,
                  side = q < 72 ? -1 : 1;
                x = side * 2.203;
                y = 0.427 + Math.floor((q % 72) / 12) * 0.354;
                z = -1.82 + (q % 12) * 0.297;
                angle = (-side * Math.PI) / 2;
                scale = 0.91;
              }
            }
          } else if (k < 3) {
            x = -0.91 + ((j + 0.5) / size - 0.5) * 3.67;
            z = 2.67 - k * 0.29;
            y = 1.1125;
            if (p.type === "w") scale = 0.68;
          } else {
            let n = (k - 3) * size + j;
            x = -2.54 + (n % 12) * 0.457;
            y = 0.591 + Math.floor(n / 12) * 0.54;
            z = -2.897;
            scale = p.type === "u" ? 0.78 : p.type === "r" ? 1.43 : 1.04;
          }
          if (!branch && !i && k > 0) {
            scale *= 0.94 + 0.095 * Math.sin(j * 7 + k * 3);
            angle += 0.118 * Math.sin(k * 19 + j);
          }
          model.position.set(x, y + (p.type === "f" ? 0.044 : 0), z);
          model.scale.setScalar(scale);
          model.rotation.set(p.type === "f" ? -1.52 : 0, angle, 0);
          model.updateMatrixWorld(true);
          units.forEach((u, l) =>
            u.setMatrixAt(k, model.children[l].matrixWorld),
          );
        }
      }
      return { ...shops[i], g, items, i, serial, branch };
    });
  function capacity(id) {
    return id < 10
      ? 15
      : id >= 170
        ? 14
        : 3 + Math.floor(48 / shops[Math.floor(id / 10)].goods.length);
  }
  const dist = (b) =>
    Math.hypot(b.g.position.x - s.p.x, b.g.position.z - s.p.z);
  const night = () =>
    weather === "Night" ||
    (weather === "Cycle" && time.value % 1200 > 525 && time.value % 1200 < 914);

  const near = () =>
    stalls.find((b) => {
      if (
        dist(b) > 6 ||
        Math.abs(s.p.y - 2.2) > 0.55 ||
        s.riding ||
        s.boating ||
        s.swim
      )
        return false;
      const local = b.g.worldToLocal(s.p.clone()),
        x = Math.abs(local.x),
        z = local.z;
      if (b.branch) return x < 2.86 && z > -4.68 && z < 2.62;
      return b.i
        ? x < 3.04 && z > -3.16 && z < 3.15
        : x < 2.56 && z > -2.1 && z < 1.84;
    });
  function stock(id, b) {
    const max = b.branch ? 1 + Math.floor(60 / b.goods.length) : capacity(id);
    const key = b.branch ? b.serial + "." + id : id;
    let rec = (data.stock[key] ??= { n: max, at: Date.now() });
    const steps = Math.floor((Date.now() - rec.at) / 180000);
    if (steps > 0) {
      rec.n = Math.min(max, rec.n + steps);
      rec.at += steps * 180000;
    }
    return rec;
  }
  let detail = null,
    held = null;
  const btn = (id, t) => '<button data-k="life:' + id + '">' + t + "</button>";
  function menu(key, show) {
    const b = near();
    let message = "",
      p = get(+key.split("-")[1]);
    const [op] = key.split("-");
    const own = data.owned;
    if (op === "pack" || op === "hold" || op === "use" || op === "store") {
      if (op === "store") data.held = null;
      if (p && own[p.id] > 0 && !s.action && !s.carry) {
        if (op === "hold") data.held = p.id;
        if (op === "use" && p.use) {
          const u = p.use;
          if (u === "e") s.hunger = Math.max(0, s.hunger - 24);
          else if (u === "d") s.thirst = Math.max(0, s.thirst - 32);
          else if (u === "h") s.hygiene = Math.min(100, s.hygiene + 25);
          else if (u === "m") s.health = Math.min(100, s.health + 8);
          else {
            s.bag[u]++;
            s.slots[s.slot] = u;
          }
          if (!--own[p.id] && data.held === p.id) data.held = null;
          message = p.label + " ব্যবহার করেছেন।";
        }
      }
      c.save();
      return show(
        "আমার ব্যাগ",
        btn("list", "বাজার") +
          (data.held != null ? btn("store", "হাত খালি করুন") : "") +
          "<p>" +
          message +
          "</p>" +
          all
            .filter((a) => own[a.id])
            .map(
              (a) =>
                "<div>" +
                a.label +
                " × " +
                own[a.id] +
                btn(
                  "hold-" + a.id,
                  data.held === a.id ? "হাতে আছে" : "হাতে নিন",
                ) +
                (a.use
                  ? btn(
                      "use-" + a.id,
                      {
                        e: "খান",
                        d: "পান করুন",
                        m: "ব্যান্ডেজ লাগান",
                        h: "পরিষ্কার করুন",
                      }[a.use] || "সরঞ্জামে নিন",
                    )
                  : "") +
                "</div>",
            )
            .join(""),
      );
    }
    const bag = btn("pack", "আমার ব্যাগ");
    if (!b)
      return show(
        "গ্রামের বাজার",
        bag +
          "<p>দোকানের ভেতরে ঢুকে পণ্যে ট্যাপ করুন।</p>" +
          stalls
            .slice()
            .sort((a, b) => dist(a) - dist(b))
            .map((a) => a.name + " · " + Math.round(dist(a)) + " মি")
            .join("<br>"),
      );
    if (op === "list") detail = null;
    if (p && b.goods.includes(p)) {
      detail = p.id;
      if (op === "take" || op === "steal") {
        const rec = stock(p.id, b);
        if (!rec.n) message = "মজুত শেষ। কিছুক্ষণ পর আবার দেখুন।";
        else if (s.carry || s.action || s.riding || s.pushing)
          message = "আগে হাত খালি করুন।";
        else {
          if(op==="steal" && !c.police.theft(show))return;
          rec.n--;
          own[p.id] = (own[p.id] || 0) + 1;
          data.held = p.id;
          message = p.label + " ব্যাগে রাখা হয়েছে। মোট " + own[p.id];
          c.save();
        }
      }
    }
    const a = b.goods.find((g) => g.id === detail);
    let html = bag + btn("list", "পণ্যসমূহ") + "<p>নিজে নিন · টাকা লাগবে না</p>";
    if (message) html += '<p style="color:#ffe2a1">' + message + "</p>";
    if (a && [0, 1, 2, 4, 5, 170, 171, 172, 173, 174].includes(a.id))
      html += '<div id="packView"></div>';
    if (a)
      html +=
        "<b>" +
        a.label +
        " · মজুত " +
        stock(a.id, b).n +
        "</b> " +
        (stock(a.id, b).n ? btn("take-" + a.id, "ব্যাগে নিন") + btn("steal-"+a.id,"চুরি করুন") : "শেষ");
    else
      html += b.goods
        .map((a) => btn("ask-" + a.id, a.label + " × " + stock(a.id, b).n))
        .join("");
    show(b.name, html);
    if (a) inspectPack(a.id, document.querySelector("#packView"));
  }
  let press;
  canvas.addEventListener(
    "pointerdown",
    (e) => (press = [e.clientX, e.clientY]),
  );
  canvas.addEventListener("pointerup", (e) => {
    const b = near();
    if (
      !b ||
      !press ||
      Math.hypot(e.clientX - press[0], e.clientY - press[1]) > 7
    )
      return;
    const r = canvas.getBoundingClientRect(),
      ray = new T.Raycaster();
    ray.setFromCamera(
      {
        x: ((e.clientX - r.x) / r.width) * 2 - 1,
        y: 1 - ((e.clientY - r.y) / r.height) * 2,
      },
      cam,
    );
    let hit = ray.intersectObjects(b.items.filter((a) => a.visible))[0]?.object;
    while (hit && hit.parent !== b.g) hit = hit.parent;
    if (hit) c.openShop?.("ask-" + hit.userData.id);
  });
  const meadow = micro(scene, s, night),
    birds = orchard(scene, s, night);
  const ducks = swimming(scene, s, night);
  const herd = herds(scene, s, night);
  const wild = waterLife(scene, s, bank, night, c, man);
  function update(dt) {
    wild(dt);
    meadow(dt);
    birds(dt);
    ducks(dt);
    herd.tick(dt, cam);

    for (let a of stalls) {
      a.g.visible = dist(a) < 18;
      if (a.g.visible)
        for (let item of a.items) {
          const remaining = stock(item.userData.id, a).n;
          item.count = dist(a) < 7 ? remaining : Math.min(4, remaining);
        }
    }
    if ((held?.userData.id ?? null) !== data.held) {
      held?.removeFromParent();
      held = null;
      if (get(data.held)) {
        held = product(get(data.held));
        held.userData.id = data.held;
        man.bones.HandR.add(held);
        held.position.set(0, 0.075, 0);
      }
    }
    if (held) held.visible = !s.carry && !s.action && !s.riding && !s.boating;
  }
  return { update, menu, near, stalls, herd };
}
