import { pasture, farms, quiet } from "./habitat";
import * as T from "three";
import { height, bank } from "../world";
import { clearance } from "../nature";
import { weather } from "../sky";
import trees from "../grove";
import layout from "../layout.json";
const { sin, cos, atan2, hypot, PI, max, min } = Math;
const cache = new Map();
function load(kind) {
  if (!cache.has(kind)) {
    const path = "./fauna/" + kind;
    cache.set(
      kind,
      Promise.all([
        fetch(path + ".json").then((r) => r.json()),
        fetch(path + ".bin").then((r) => r.arrayBuffer()),
        new T.TextureLoader().loadAsync(path + ".webp"),
      ]).then(([meta, bytes, map]) => {
        map.colorSpace = T.SRGBColorSpace;
        const material = new T.MeshStandardMaterial({
          map,
          side: T.DoubleSide,
          roughness: 0.88,
        });
        let offset = 0;
        for (let v of Object.values(meta.clips)) {
          v.push(offset);
          offset += v[0] * meta.count * 3;
        }
        return { ...meta, material, frames: new Int16Array(bytes) };
      }),
    );
  }
  return cache.get(kind);
}
function animal(def) {
  const { index, uv, count, material, frames, clips } = def;
  const geo = new T.BufferGeometry();
  const pos = new T.BufferAttribute(
    new Float32Array(index.length * 3),
    3,
  ).setUsage(T.DynamicDrawUsage);
  const normal = new T.BufferAttribute(
    new Float32Array(pos.array.length),
    3,
  ).setUsage(T.DynamicDrawUsage);
  geo.setAttribute("position", pos);
  geo.setAttribute("normal", normal);
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  const o = new T.Mesh(geo, material);
  const vertices = new Float32Array(count * 3),
    smooth = new Float32Array(count * 3);
  o.receiveShadow = true;
  o.castShadow = true;
  o.frustumCulled = false;
  let prev = false;
  function sample(name, phase, dt, fly) {
    const [n, d, base] = clips[name] || clips.idle;
    const f = ((phase % d) / d) * (n - 1),
      k = Math.floor(f),
      t = f - k,
      stride = count * 3,
      a = base + k * stride;
    const w = prev ? 1 - Math.exp(-dt * 25) : 1;
    let bottom = 10;
    for (let j = 0; j < stride; j++) {
      const v = (frames[a + j] * (1 - t) + frames[a + stride + j] * t) / 8192;
      vertices[j] += (v - vertices[j]) * w;
      if (j % 3 === 1) bottom = min(bottom, vertices[j]);
    }
    prev = true;
    smooth.fill(0);
    for (let i = 0; i < index.length; i++) {
      const b = index[i] * 3;
      pos.setXYZ(
        i,
        vertices[b],
        vertices[b + 1] - (fly ? 0 : bottom),
        vertices[b + 2],
      );
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    for (let j = 0; j < index.length; j++) {
      const p = index[j] * 3;
      for (let i = 0; i < 3; i++) smooth[p + i] += normal.array[3 * j + i];
    }
    for (let j = 0; j < index.length; j++) {
      const p = index[j] * 3;
      normal.setXYZ(j, smooth[p], smooth[p + 1], smooth[p + 2]);
    }
    geo.normalizeNormals();
    normal.needsUpdate = true;
  }
  return { o, sample, clips };
}
export function herds(scene, s, night) {
  const animals = [],
    pool = {},
    flock = [];
  const blocked = (x, z, r) =>
    trees.some((t) => Math.abs(t.x - x) < r && Math.abs(t.z - z) < r);
  function populate(x, z, types) {
    const originX = x,
      originZ = z,
      clear = clearance(x, z);
    for (let j = 0; j < types.length; j++) {
      const [kind, size = 1] = types[j],
        r =
          size *
          (kind === "hen"
            ? 0.33
            : kind === "goat" || kind === "dog"
              ? 0.6
              : 1.1);
      const valid = (x, z) =>
        quiet(x, z) &&
        Math.abs(x - originX) < 5 - r &&
        Math.abs(z - originZ) < 8 - r &&
        clear(x - r, z) &&
        clear(x + r, z) &&
        clear(x, z - r) &&
        clear(x, z + r) &&
        bank(x, z) > 5.5 &&
        !blocked(x, z, r + 0.32);
      for (let f = 0; f < 110; f++) {
        let angle = 2.4 * f + j * 1.89,
          R = 0.78 * Math.sqrt(f);
        let u = x + R * cos(angle),
          v = z + R * sin(angle);
        if (
          !valid(u, v) ||
          animals.some((b) => hypot(b.x - u, b.z - v) < r + b.r + 0.65)
        )
          continue;
        animals.push({
          kind,
          size,
          r,
          valid,
          x: u,
          z: v,
          hx: u,
          hz: v,
          id: animals.length,
          turn: j * 1.7,
          think: 2 + j * 0.4,
          phase: j * 0.79,
          delay: 0,
          speed: 0,
          mode: j % 2 ? "feed" : "idle",
        });
        break;
      }
    }
  }
  const cattle = [["cow"], ["cattle"], ["cow", 0.56]],
    goats = [["goat"], ["goat", 0.52], ["goat", 0.85]],
    yard = [["hen"], ["hen", 0.44], ["hen", 0.37], ["hen", 0.91], ["dog"]];
  for (const [x, z, k] of [...pasture, ...farms])
    populate(x, z, { cattle, goats, yard }[k]);
  for (let i = 0; i < 7; i++)
    animals.push({
      kind: "crow",
      fly: true,
      id: i,
      size: 0.83 + i * 0.03,
      x: -40 + i,
      z: 101,
      phase: i * 0.52,
      delay: 0,
    });
  let listener,
    unlocked = false;
  const sounds = {};
  function init() {
    if (unlocked) return;
    listener = new T.AudioListener();
    listener.context.resume();
    unlocked = true;
    for (const k of ["cattle_01", "chicken_10", "day_tropical_10"])
      new T.AudioLoader().load("./fauna/" + k + ".mp3", (a) => (sounds[k] = a));
  }
  window.addEventListener("pointerdown", init, { once: true });
  window.addEventListener("keydown", init, { once: true });
  let nextSound = 3,
    ambient;
  function voice(b, k) {
    if (!listener || !sounds[k] || !s.volume) return;
    const src = new T.PositionalAudio(listener);
    src.setBuffer(sounds[k]);
    src.setRefDistance(4);
    src.setRolloffFactor(1.65);
    src.setVolume(s.volume * 0.64);
    b.body.o.add(src);
    src.onEnded = () => {
      src.isPlaying = false;
      src.removeFromParent();
      src.disconnect();
    };
    src.play();
  }
  function tick(dt, cam) {
    const dark = night(),
      rain = weather === "Rain";
    if (listener && !listener.parent) cam.add(listener);
    if (listener && sounds.day_tropical_10 && !ambient) {
      ambient = new T.Audio(listener);
      ambient.setBuffer(sounds.day_tropical_10);
      ambient.setLoop(true);
      ambient.play();
    }
    if (ambient) ambient.setVolume(dark || rain ? 0 : s.volume * 0.19);
    for (const b of animals) {
      const { kind, id, fly } = b;
      if (fly) {
        const t = s.t * 0.16 + id * 0.067;
        b.x = 85 + (26 + id) * sin(t);
        b.z = 367 + (22 + id) * cos(t);
        b.turn = atan2((26 + id) * cos(t), -(22 + id) * sin(t)) + PI;
        b.mode = sin(t * 4 + id) < -0.4 ? "walk" : "idle";
      }
      const d = hypot(b.x - s.p.x, b.z - s.p.z);
      if (d > (fly ? 92 : 47) || (fly && (dark || rain))) {
        if (b.body) {
          b.body.o.visible = false;
          (pool[kind] ??= []).push(b.body);
          b.body = null;
        }
        continue;
      }
      if (!b.body) {
        const free = pool[kind]?.pop();
        if (free) {
          b.body = free;
          b.delay = 0.25;
        } else if (!b.loading) {
          b.loading = true;
          load(kind).then((def) => {
            b.body = animal(def);
            b.delay = 0.25;
            b.body.o.visible = false;
            scene.add(b.body.o);
            b.loading = false;
          });
        }
        if (!b.body) continue;
      }
      const { o, sample, clips } = b.body;
      o.visible = true;
      o.scale.setScalar(b.size);
      o.castShadow = d < 21;
      const close = d < 2.7 + b.r && !fly;
      if (!fly) {
        b.think -= dt;
        if (close || b.think <= 0) {
          const returnHome = hypot(b.hx - b.x, b.hz - b.z) > 4;
          if (close) {
            b.turnTo = atan2(b.x - s.p.x, b.z - s.p.z);
            b.mode = "run";
            b.think = 0.8;
          } else if (dark || rain) {
            b.mode = "rest";
            b.think = 2;
          } else {
            b.think = 2.6 + 1.6 * sin(id + s.t * 0.89);
            b.mode =
              returnHome || sin(s.t * 2 + id) > 0.12
                ? "walk"
                : cos(s.t + id) < 0.25
                  ? "feed"
                  : "idle";
            b.turnTo = returnHome
              ? atan2(b.hx - b.x, b.hz - b.z)
              : b.turn + 1.7 * cos(id * 2 + s.t);
          }
        }
        let turn = (b.turnTo ?? b.turn) - b.turn;
        b.turn += atan2(sin(turn), cos(turn)) * min(1, dt * (close ? 6 : 2.3));
        const speed =
          (b.mode === "walk" ? 0.68 : b.mode === "run" ? 2.42 : 0) *
          b.size *
          (kind === "hen" ? 0.58 : 1);
        b.speed = T.MathUtils.damp(b.speed, speed, 6, dt);
        const x = b.x + sin(b.turn) * dt * b.speed,
          z = b.z + cos(b.turn) * dt * b.speed;
        if (b.speed > 0.001) {
          if (
            hypot(x - b.hx, z - b.hz) < 7 &&
            b.valid(x, z) &&
            !animals.some(
              (a) => a !== b && !a.fly && hypot(a.x - x, a.z - z) < a.r + b.r,
            )
          ) {
            b.x = x;
            b.z = z;
          } else {
            b.turnTo = atan2(b.hx - b.x, b.hz - b.z);
            b.speed = 0;
            b.mode = "idle";
            b.think = 1;
          }
        }
        if (
          !dark &&
          s.t > nextSound &&
          d < 16 &&
          (kind === "cow" || kind === "hen") &&
          unlocked
        ) {
          voice(b, kind === "cow" ? "cattle_01" : "chicken_10");
          nextSound = s.t + 9 + 4 * sin(s.t);
        }
      }
      o.position.set(
        b.x,
        fly ? 10 + 1.1 * sin(s.t * 0.9 + id) + id * 0.29 : height(b.x, b.z),
        b.z,
      );
      o.rotation.y = b.turn;
      let mode = b.mode;
      if (!clips[mode])
        mode = mode === "run" ? "walk" : mode === "walk" ? "run" : "idle";
      b.phase +=
        dt *
        (fly
          ? 2.5
          : dark && !close
            ? 0.22
            : b.mode === "run" && !clips.run
              ? 2.4
              : b.mode === "walk" && kind === "dog"
                ? 0.52
                : kind === "hen"
                  ? 0.56
                  : 1);
      b.delay += dt;
      if (b.delay > (d < 12 ? 0.022 : d < 24 ? 0.056 : 0.1)) {
        sample(mode, b.phase, b.delay, fly);
        b.delay = 0;
      }
    }
  }
  return { tick, animals };
}
