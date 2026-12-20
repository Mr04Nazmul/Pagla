import * as T from "three";
import layout from "../layout.json";
import parcels from "../parcels.json";
const V = T.Vector3,
  up = new V(0, 1, 0);
const roads = new Map(layout.roads.map((r) => [r.id, r.width]));
export function parking(primary) {
  const list = [];
  function add(id, place, x, z, yaw, first = false) {
    const p = new V(x, 2.15, z);
    if (list.some((a) => a.p.distanceTo(p) < 3.85)) return;
    list.push({
      id,
      place,
      p,
      q: new T.Quaternion().setFromAxisAngle(up, yaw),
      first,
    });
  }
  const types = ["roadster", "rickshaw", "van"];
  [primary, ...types.filter((k) => k !== primary), "roadster"].forEach(
    (id, i) =>
      add(id, "bazaar", -32.01 + [0, -5, 10, 16][i], 96.48, Math.PI / 2, true),
  );
  // Face along the road with the mounting side away from the building.
  let home = 0,
    shop = 0;
  for (const b of [...layout.buildings, ...parcels.sites]) {
    const kind = b.kind || b.type;
    if (kind === "graves" || !b.access) continue;
    let id = "roadster";
    if (kind === "home") {
      if (home++ % 2) continue;
      if (home % 7 === 0) id = "van";
    } else if (
      kind === "farm" ||
      ["hardware", "rice", "agriculture", "fish"].includes(kind)
    )
      id = "van";
    else if (["primary", "secondary", "madrasa", "cycle"].includes(kind))
      id = "roadster";
    else if (
      [
        "stand",
        "bus",
        "clinic",
        "mosque",
        "masjid",
        "council",
        "hall",
        "eidgah",
      ].includes(kind)
    )
      id = "rickshaw";
    else {
      if (shop++ % 2) continue;
      id = types[shop % 3];
    }
    const [[gx, gz], [rx, rz]] = b.access;
    const angle = Math.atan2(rx - gx, rz - gz);
    const inward = new V(Math.sin(angle), 0, Math.cos(angle));
    const side = new V(inward.z, 0, -inward.x);
    const gap = Math.hypot(rx - gx, rz - gz);
    const verge = Math.min(gap - 0.75, (roads.get(b.street) || 4) / 2 + 0.85);
    for (const shift of kind === "stand"
      ? [-3.5, 1, 5.5]
      : [kind === "home" ? (b.id === "home-136" ? -3.1 : 3.1) : 2.25]) {
      const pos = new V(rx, 0, rz)
        .addScaledVector(inward, -verge)
        .addScaledVector(side, shift);
      add(id, b.id, pos.x, pos.z, angle + Math.PI / 2);
    }
  }
  return list;
}

export function streamParking(all, list, s, ph) {
  const zero = new V();
  let prior = null;
  function activate(slot, u) {
    const { p, q } = slot;
    if (!slot.used && !slot.first) {
      // Query the loaded road tiles and solid geometry at both axles and entry.
      const probes = [
        [0, 0.55],
        [0, -(slot.id === "roadster" ? 0.53 : 1.16)],
        [-0.63, 0],
        [0, 0],
      ];
      if (slot.id !== "roadster") probes.push([-0.62, -1.1], [0.62, -1.1]);
      const ground = probes.map(([x, z]) =>
        ph.footing(new V(x, 0, z).applyQuaternion(q).add(p), u.cart.body),
      );
      if (ground.some((g) => !g || g.y < 1.84 || g.y > 2.38)) return;
      p.y = ground[3].y + 0.025;
    }
    const body = u.cart.body;
    body.setEnabled(true);
    body.setTranslation(p, true);
    body.setRotation(q, true);
    body.setLinvel(zero, true);
    body.setAngvel(zero, true);
    u.slot = slot;
    slot.live = u;
    slot.used = true;
    u.model.visible = true;
  }
  for (const u of all) {
    u.cart.body.setEnabled(false);
    u.model.visible = false;
    u.panel.hidden = true;
  }
  return function stream(current, locked) {
    if (prior && prior.distanceToSquared(s.p) < 1) return;
    prior = s.p.clone();
    for (const u of all) {
      if (!u.slot || (locked && u === current)) continue;
      const b = u.cart.body;
      u.slot.p.copy(b.translation());
      u.slot.q.copy(b.rotation());
      if (u.slot.p.distanceTo(s.p) > 24) {
        u.slot.live = null;
        u.slot = null;
        u.model.visible = false;
        u.panel.hidden = true;
        b.setTranslation(new V(0, -100, 0), false);
        b.setEnabled(false);
      }
    }
    const dist = (a) => a.p.distanceToSquared(s.p);
    for (const slot of list
      .filter((a) => !a.live && dist(a) < 20 ** 2)
      .sort((a, b) => dist(a) - dist(b))) {
      const vacant = all.find((u) => !u.slot && u.id === slot.id);
      if (vacant) activate(slot, vacant);
    }
  };
}
