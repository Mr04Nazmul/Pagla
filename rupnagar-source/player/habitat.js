import layout from "../layout.json" with { type: "json" };
import parcels from "../parcels.json" with { type: "json" };
const { cos, sin, hypot, abs, min, max } = Math;
const occupied = [
  ...layout.buildings,
  ...parcels.sites.filter((a) => a.kind !== "farm"),
].map((b) => [b.x, b.z, hypot(b.width || b.w, b.depth || b.d) * 0.5]);
const routes = [...layout.roads, ...layout.bridges].flatMap((a) =>
  a.points
    .slice(1)
    .map(([x, z], i) => [
      x,
      z,
      a.points[i][0] - x,
      a.points[i][1] - z,
      a.width / 2,
    ]),
);
export function settlementDistance(x, z) {
  let d = Infinity;
  for (const [u, v, r] of occupied) d = min(d, hypot(u - x, v - z) - r);
  return d;
}
export function roadDistance(x, z) {
  let d = Infinity;
  for (const [u, v, a, b, w] of routes) {
    let f = max(0, min(1, ((x - u) * a + (z - v) * b) / (a * a + b * b || 1)));
    d = min(d, hypot(x - u - a * f, z - v - b * f) - w);
  }
  return d;
}
// A fallow plot between existing bunds measures 11 x 18 m.
export const pasture = [
  [106.5, 388, "cattle"],
  [128.5, 406, "goats"],
  [172.5, 424, "cattle"],
  [240.5, 386, "goats"],
  [240.5, 440, "cattle"],
  [6.5, 370, "goats"],
  [-453.5, -328, "cattle"],
  [-453.5, -382, "goats"],
];
export const farms = parcels.sites
  .filter((b) => b.kind === "farm" && settlementDistance(b.x, b.z) > 93)
  .map((b) => [b.x + 21 * cos(b.a), b.z - 21 * sin(b.a), "yard"]);
export const duckPonds = layout.ponds.filter(
  ([x, z, w, d]) => settlementDistance(x, z) > max(w, d) + 45,
);
export function quiet(x, z) {
  return settlementDistance(x, z) > 55 && roadDistance(x, z) > 3;
}
