import {second,asset} from './cast.js'
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
const V = T.Vector3,
  pi = Math.PI;
const views = {
  Face: [0, 1.566, 0.08, 0.826, 0, 0.014],
  Front: [0, 0.85, 0, 4.44, 0, 0.085],
  Back: [0, 0.85, 0, 4.44, pi, 0.08],
  Left: [0, 0.85, 0, 4.44, pi / 2, 0.08],
  Right: [0, 0.85, 0, 4.44, -pi / 2, 0.08],
  Hair: [0, 1.626, 0.045, 0.614, -0.51, 0.43],
  Hand: [0.27, 0.81, 0.039, 0.766, 1.19, 0.06],
  Shirt: [0, 1.13, 0.07, 1.61, 0.32, 0.1],
  Sandals: [0.18, 0.09, 0.095, 0.818, 0.55, 0.46],
  House: [0, 0.91, 0, 5.44, 0.22, 0.095],
  Grocery: [0, 1.03, 0, 5.86, -0.33, 0.073],
  Road: [0, 1.02, 0, 5.96, 0.08, 0.057],
};
if(second){views.Sneakers=views.Sandals;delete views.Sandals}
export function portrait(scene, cam, home, clock, exit, resize) {
  const loader = new GLTFLoader(new T.LoadingManager()).setMeshoptDecoder(
    MeshoptDecoder,
  );
  const studio = new T.Scene(),
    stand = new T.Group(),
    focus = new V();
  studio.background = new T.Color(second?0xe9e9ef:0xd9cbb8);
  studio.add(new T.HemisphereLight(0xfff8f3, 0xffe0d3, 1.82));
  for (const [x, y, z, l] of [
    [3, 4, 5, 1.94],
    [-2, 3, -2, 3.7],
  ]) {
    const light = new T.DirectionalLight(0xfff1de, l);
    light.position.set(x, y, z);
    studio.add(light);
  }
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.24, 0.71),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        "varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec2 p;void main(){vec2 q=vec2(abs(p.x)-.149,p.y+.094);float a=.5*exp(-dot(q*q,vec2(258.,13.)))+.22*exp(-dot(p,p)*22.);gl_FragColor=vec4(.06,.025,.01,a);}",
    }),
  );
  shadow.rotation.x = -pi / 2;
  shadow.position.y = 0.002;
  stand.add(shadow);
  let active = false,
    inside = true,
    current = "Face",
    model,
    request = 0,
    theta = 0,
    phi = 0,
    dist = 1,
    goal = 1,
    grade = 0,
    low = false;
  const ui = document.createElement("section");
  ui.id = "portrait";
  ui.innerHTML =
    '<div class="identity"><small>AMAR GRAM</small><b>আমার গ্রাম</b></div><button class="return">× &nbsp; Exit preview</button><div class="inspect"><div class="choices"></div><div class="orbitHint">Drag to rotate &nbsp; · &nbsp; Pinch or scroll to zoom</div></div>';
  document.body.append(ui);
  if(second)ui.querySelector('.identity b').textContent='চরিত্র ২'
  const choices = ui.querySelector(".choices"),
    hint = ui.querySelector(".orbitHint");
  for (let k in views) {
    let b = document.createElement("button");
    b.textContent = k;
    b.onclick = () => view(k);
    choices.append(b);
  }
  ui.querySelector(".return").onclick = exit;
  function dispose(root) {
    if (!root) return;
    root.removeFromParent();
    const resources = new Set();
    root.traverse((o) => {
      if (o.isMesh) {
        resources.add(o.geometry);
        resources.add(o.material);
        if (o.skeleton) resources.add(o.skeleton);
        for (let v of Object.values(o.material))
          if (v?.isTexture) resources.add(v);
      }
    });
    resources.forEach((o) => o.dispose());
  }
  async function load(lite) {
    const id = ++request;
    low = lite;
    hint.textContent = "Loading character…";
    try {
      const { scene: root } = await loader.loadAsync(
        asset(lite),
      );
      if (!active || id !== request) {
        dispose(root);
        return;
      }
      root.updateMatrixWorld(true);
      const bounds = new T.Box3().setFromObject(root, true);
      const scale = 1.7 / (bounds.max.y - bounds.min.y);
      root.scale.multiplyScalar(scale);
      root.position.y = -bounds.min.y * scale;
      const locks = root.getObjectByName("Locks");
      if (locks)
        locks.traverse((o) => {
          if (o.isMesh) {
            o.material = o.material.clone();
            o.material.onBeforeCompile = (s) => {
              s.uniforms.breeze = clock;
              s.vertexShader =
                "uniform float breeze;\n" +
                s.vertexShader.replace(
                  "#include <project_vertex>",
                  `
     vec3 rel=(modelMatrix*vec4(transformed,1.)).xyz-modelMatrix[3].xyz;
     float tip=smoothstep(.08,.83,uv.y);
     float flutter=sin(breeze*2.45+rel.x*22.+rel.z*11.)+.37*sin(4.1*breeze+rel.z*31.);
     transformed+=inverse(mat3(modelMatrix))*vec3(.0062*tip*flutter,.0016*tip*sin(breeze*2.67),.0023*tip*sin(breeze*2.2+rel.x*17.));
     #include <project_vertex>`,
                );
            };
          }
        });
      root.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = o.receiveShadow = true;
          o.frustumCulled = false;
        }
      });
      dispose(model);
      model = root;
      stand.add(model);
      hint.textContent = "Drag to rotate  ·  Pinch or scroll to zoom";
    } catch (err) {
      if (id === request) {
        hint.textContent = "Could not load character. Exit and retry.";
        console.error(err);
      }
    }
  }
  function view(name) {
    current = name;
    for (let b of choices.children)
      b.classList.toggle("active", b.textContent === name);
    const [x, y, z, d, a, h] = views[name];
    theta = a;
    phi = h;
    goal = dist = d;
    inside = !["House", "Grocery", "Road"].includes(name);
    stand.rotation.y = 0;
    stand.position.set(0, 0, 0);
    if (name === "House") {
      stand.rotation.y = (home.rotation * pi) / 180;
      stand.position
        .set(0.042, 2.27, 3.625)
        .applyAxisAngle(new V(0, 1, 0), stand.rotation.y)
        .add(new V(home.x, 0, home.z));
    }
    if (name === "Grocery") stand.position.set(-24, 2.072, 95.45);
    if (name === "Road") {
      stand.position.set(-54, 2.1338, 100);
      stand.rotation.y = pi / 2;
    }
    (inside ? studio : scene).add(stand);
    focus
      .set(x, y, z)
      .applyAxisAngle(new V(0, 1, 0), stand.rotation.y)
      .add(stand.position);
    const lite = grade === 0 || ((grade === 1 || innerWidth < 620) && d > 3);
    if (
      !request ||
      low !== lite ||
      (!model && !hint.textContent.startsWith("Loading"))
    )
      return load(lite);
  }
  function stop() {
    if (!active) return;
    active = false;
    request++;
    stand.removeFromParent();
    dispose(model);
    model = null;
    document.body.classList.remove("inspecting");
    hint.textContent = "";
    resize();
  }
  return {
    get active() {
      return active;
    },
    get ready() {
      return !!model;
    },
    get model() {
      return model;
    },
    get stand() {
      return stand;
    },
    get inside() {
      return inside;
    },
    get target() {
      return inside ? studio : scene;
    },
    start(q, name = "Face") {
      active = true;
      grade = q;
      document.body.classList.add("inspecting");
      return view(name);
    },
    view,
    stop,
    rotate(x, y) {
      theta -= x * 0.008;
      phi = T.MathUtils.clamp(phi + y * 0.007, -1.28, 1.38);
    },
    zoom(step) {
      goal = T.MathUtils.clamp(goal * Math.exp(step), 0.235, 11);
    },
    update(dt) {
      dist += (goal - dist) * (1 - Math.exp(-14 * dt));
      cam.fov = cam.aspect < 0.75 ? 36 : 30;
      cam.near = 0.006;
      cam.far = inside ? 25 : 14000;
      const a = theta + stand.rotation.y,
        r = dist * Math.max(1, 0.51 / cam.aspect);
      cam.position.setFromSphericalCoords(r, pi / 2 - phi, a).add(focus);
      cam.position.y = Math.max(stand.position.y + 0.025, cam.position.y);
      cam.lookAt(focus);
      cam.updateProjectionMatrix();
    },
  };
}
