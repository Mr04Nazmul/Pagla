import { Vector3, MathUtils } from "three";
import {
  createElement,
  Map,
  LocateFixed,
  RotateCw,
  Maximize2,
  Gamepad2,
} from "lucide";
import "./overview.css";

export function overview(cam, s, ui) {
  const icon = (i) => createElement(i, { width: 20, height: 20 }).outerHTML;
  const open = document.createElement("button");
  open.id = "openAtlas";
  open.innerHTML = icon(Map) + " ৩৬০° ম্যাপ";
  open.title = "M";
  document.querySelector("#game").append(open);
  const panel = document.createElement("div");
  panel.id = "atlas";
  panel.hidden = true;
  panel.innerHTML = `
 <button id="resumeVillage">${icon(Gamepad2)} খেলায় ফিরুন</button>
 <button id="freeVillage">${icon(Map)} আগের মতো ঘুরুন</button>
 <div class="atlas-tools">
 <button id="fitVillage">${icon(Maximize2)} পুরো গ্রাম</button>
 <button id="findPlayer" aria-label="আমার অবস্থান">${icon(LocateFixed)}</button>
 <button id="spinVillage" aria-label="নিজে ঘুরুক" aria-pressed="false">${icon(RotateCw)}</button>
 </div>
 <div class="atlas-scale"><button aria-label="কাছে" id="nearer">+</button><button aria-label="দূরে" id="farther">−</button></div>
 <div class="atlas-tip">টেনে ঘোরান · দুই আঙুলে সরান বা জুম করুন</div>`;
  document.body.append(panel);
  const $ = (id) => panel.querySelector("#" + id);
  const center = new Vector3(),
    points = new window.Map();
  const { clamp } = MathUtils;
  let yaw = 0,
    pitch = 1.19,
    radius = 1900,
    auto = false;
  function spin(v) {
    auto = v;
    $("spinVillage").setAttribute("aria-pressed", String(v));
  }
  function fit() {
    center.set(0, 0, 0);
    yaw = 0;
    pitch = 1.19;
    radius = 1480 / Math.min(1, innerWidth / innerHeight);
    spin(false);
  }
  function toggle(active) {
    ui.reset();
    points.clear();
    panel.hidden = !active;
    document.body.classList.toggle("in-atlas", active);
    if (active) {
      fit();
      $("resumeVillage").focus({ preventScroll: true });
    } else open.focus({ preventScroll: true });
  }
  $("freeVillage").onclick = () => location.assign(location.search.includes("eco") ? "?village&eco" : "?village");
  open.onclick = () => toggle(true);
  document.querySelector("#game .mini canvas").onclick = open.onclick;
  $("resumeVillage").onclick = () => toggle(false);
  $("fitVillage").onclick = fit;
  $("findPlayer").onclick = () => {
    center.copy(s.p);
    radius = 60;
    pitch = 0.88;
    spin(false);
  };
  $("spinVillage").onclick = () => spin(!auto);
  function zoom(f) {
    radius = clamp(
      radius * f,
      32,
      Math.max(2100, 2000 / Math.min(1, cam.aspect)),
    );
  }
  $("nearer").onclick = () => zoom(0.65);
  $("farther").onclick = () => zoom(1 / 0.65);
  function pan(dx, dy) {
    const k = radius / innerHeight;
    center.x = clamp(
      center.x - k * (dx * Math.cos(yaw) + dy * Math.sin(yaw)),
      -495,
      495,
    );
    center.z = clamp(
      center.z - k * (dy * Math.cos(yaw) - dx * Math.sin(yaw)),
      -495,
      495,
    );
  }
  panel.oncontextmenu = (e) => e.preventDefault();
  panel.onwheel = (e) => {
    e.preventDefault();
    zoom(Math.exp(clamp(e.deltaY * 0.0015, -0.55, 0.55)));
  };
  panel.onpointerdown = (e) => {
    if (e.target.closest("button") || points.size >= 2) return;
    spin(false);
    panel.setPointerCapture(e.pointerId);
    points.set(e.pointerId, [e.clientX, e.clientY]);
  };
  panel.onpointermove = (e) => {
    const old = points.get(e.pointerId);
    if (!old) return;
    const x = e.clientX,
      y = e.clientY,
      dx = x - old[0],
      dy = y - old[1];
    if (points.size === 2) {
      const [a, b] = [...points.values()].find((p) => p !== old);
      zoom(
        Math.max(1, Math.hypot(a - old[0], b - old[1])) /
          Math.max(1, Math.hypot(a - x, b - y)),
      );
      pan(dx / 2, dy / 2);
    } else if (e.buttons === 2 || e.shiftKey) pan(dx, dy);
    else {
      yaw -= (dx * 2 * Math.PI) / innerWidth;
      pitch = clamp(pitch + (dy * 2) / innerHeight, 0.36, 1.565);
    }
    points.set(e.pointerId, [x, y]);
  };
  panel.onpointerup =
    panel.onpointercancel =
    panel.onlostpointercapture =
      (e) => points.delete(e.pointerId);
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.code === "KeyM" || (!panel.hidden && e.code === "Escape")) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) toggle(panel.hidden);
      } else if (!panel.hidden) {
        e.stopImmediatePropagation();
        if (e.code === "Equal") zoom(0.8);
        if (e.code === "Minus") zoom(1.25);
      }
    },
    true,
  );
  if (new URLSearchParams(location.search).has("overview")) toggle(true);
  return (dt) => {
    if (panel.hidden) return false;
    if (auto) yaw = (yaw + dt * 0.22) % (2 * Math.PI);
    cam.position
      .setFromSphericalCoords(radius, Math.PI / 2 - pitch, yaw)
      .add(center);
    cam.position.y = Math.max(25, cam.position.y);
    cam.near = 0.5;
    cam.fov = 54;
    cam.updateProjectionMatrix();
    cam.lookAt(center);
    return true;
  };
}
