import {
  BoxGeometry, CylinderGeometry, DirectionalLight, Group, HemisphereLight, Mesh,
  MeshStandardMaterial, OrthographicCamera, Scene, WebGLRenderer,
} from "three";
import { capacity } from "./cargo.js";

const wagonColors = [0x508775, 0xbf743c];
const boxPositions = [
  [-.84, .82, .15], [0, .82, .15], [.84, .82, .15], [-.42, 1.34, -.07], [.42, 1.34, -.07],
];
const moveDuration = 320;
const departureDuration = 620;

function buildYard(scene) {
  const materials = new Map();
  const geometries = new Set();

  function mesh(parent, geometry, color, x, y, z) {
    let material = materials.get(color);
    if (!material) {
      material = new MeshStandardMaterial({ color, roughness: .86 });
      materials.set(color, material);
    }
    geometries.add(geometry);
    const part = new Mesh(geometry, material);
    part.position.set(x, y, z);
    parent.add(part);
    return part;
  }

  function box(parent, size, color, x, y, z) {
    return mesh(parent, new BoxGeometry(...size), color, x, y, z);
  }

  const yard = new Group();
  scene.add(yard);
  box(yard, [8.6, .085, 1.92], 0xded1ae, 0, -.11, 0);
  const sleeper = new BoxGeometry(.16, .08, 1.64);
  for (let index = -10; index <= 10; index += 1) {
    mesh(yard, sleeper, 0xa28a67, index * .38, -.025, 0);
  }
  box(yard, [8.65, .055, .055], 0x747d74, 0, .032, -.56);
  box(yard, [8.65, .055, .055], 0x747d74, 0, .032, .56);

  const train = new Group();
  scene.add(train);
  box(train, [.46, .11, .13], 0x76614d, 0, .34, 0);

  const wheel = new CylinderGeometry(.22, .22, .15, 18);
  const axle = new CylinderGeometry(.078, .078, .163, 14);
  const parcel = new BoxGeometry(.67, .48, .58);
  const tape = new BoxGeometry(.13, .486, .585);
  const label = new BoxGeometry(.18, .09, .009);

  const cargo = wagonColors.map((color, wagonIndex) => {
    const wagon = new Group();
    wagon.position.x = wagonIndex === 0 ? -1.56 : 1.56;
    train.add(wagon);
    box(wagon, [2.83, .20, 1.26], color, 0, .42, 0);
    box(wagon, [2.69, .10, 1.13], 0xd8b386, 0, .55, 0);
    box(wagon, [2.88, .25, .082], color, 0, .61, .58);
    box(wagon, [2.88, .25, .065], color, 0, .61, -.58);
    box(wagon, [.084, .25, 1.19], color, -1.37, .61, 0);
    box(wagon, [.084, .25, 1.19], color, 1.37, .61, 0);
    for (const x of [-.93, .93]) {
      for (const z of [-.56, .56]) {
        mesh(wagon, wheel, 0x36483f, x, .235, z).rotation.x = Math.PI / 2;
        mesh(wagon, axle, 0xe6c18d, x, .235, z).rotation.x = Math.PI / 2;
      }
    }

    return Array.from({ length: capacity }, (_, index) => {
      const parcelGroup = new Group();
      wagon.add(parcelGroup);
      const color = index % 2 === 0 ? 0xebbd82 : 0xdba672;
      mesh(parcelGroup, parcel, color, 0, 0, 0);
      mesh(parcelGroup, tape, 0xf8dfaf, 0, 0, 0);
      mesh(parcelGroup, label, 0xffefd1, -.15, .055, .293);
      parcelGroup.position.set(...boxPositions[index]);
      parcelGroup.visible = false;
      return parcelGroup;
    });
  });

  return {
    train,
    cargo,
    dispose() {
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials.values()) material.dispose();
    },
  };
}

export function createCargoScene(host, initial, onUnavailable) {
  const canvas = document.createElement("canvas");
  let renderer;
  try {
    const context = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
    if (!context) return null;
    renderer = new WebGLRenderer({ canvas, context, alpha: true });
  } catch {
    return null;
  }

  const scene = new Scene();
  const camera = new OrthographicCamera(-4, 4, 2, -2, .1, 40);
  camera.position.set(3.15, 6.05, 8.5);
  camera.lookAt(0, .55, 0);
  scene.add(new HemisphereLight(0xfff0d5, 0xa5b8a6, 2.2));
  const sunshine = new DirectionalLight(0xffe0b6, 2.1);
  sunshine.position.set(-4, 7, 4);
  scene.add(sunshine);
  const yard = buildYard(scene);
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const parcelMoves = new Map();
  const horizontalScale = Math.hypot(camera.position.x, camera.position.z) / camera.position.z;
  let state = initial;
  let departure = null;
  let exitDistance = 0;
  let lost = false;
  let disposed = false;

  function render() {
    if (!lost) renderer.render(scene, camera);
  }

  function snap() {
    renderer.setAnimationLoop(null);
    departure = null;
    parcelMoves.clear();
    yard.train.position.x = 0;
    yard.train.visible = true;
    yard.cargo.forEach((row, wagon) => row.forEach((object, index) => {
      object.visible = index < state.loaded[wagon];
      object.position.set(...boxPositions[index]);
      object.rotation.set(0, 0, 0);
    }));
  }

  function frame(time) {
    for (const [object, move] of parcelMoves) {
      const progress = Math.min(1, Math.max(0, (time - move.start) / moveDuration));
      const eased = 1 - (1 - progress) ** 3;
      object.position.y = move.from + (move.to - move.from) * eased;
      object.rotation.z = move.out ? progress * -.16 : (1 - progress) * .16;
      if (progress >= 1) {
        object.visible = !move.out;
        parcelMoves.delete(object);
      }
    }
    if (departure !== null) {
      const progress = Math.min(1, Math.max(0, (time - departure) / departureDuration));
      yard.train.position.x = exitDistance * progress ** 2;
      if (progress >= 1) {
        yard.train.visible = false;
        departure = null;
      }
    }
    render();
    if (!parcelMoves.size && departure === null) renderer.setAnimationLoop(null);
  }

  function update(next) {
    if (lost) return;
    const previous = state;
    state = next;
    if (motion.matches || (previous.departing && !next.departing)) {
      snap();
      render();
      return;
    }
    const start = performance.now();
    for (const [wagon, row] of yard.cargo.entries()) {
      row.forEach((object, index) => {
        const wasLoaded = index < previous.loaded[wagon];
        const isLoaded = index < next.loaded[wagon];
        if (wasLoaded === isLoaded) return;
        const target = boxPositions[index][1];
        const top = target + 1.08;
        parcelMoves.set(object, {
          start, from: object.visible ? object.position.y : top, to: isLoaded ? target : top, out: !isLoaded,
        });
        object.visible = true;
      });
    }
    if (!previous.departing && next.departing) departure = start;
    if (parcelMoves.size || departure !== null) renderer.setAnimationLoop(frame);
    else render();
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = host;
    if (!width || !height || lost) return;
    const aspect = width / height;
    const vertical = Math.max(3.5, 7.65 / aspect);
    camera.top = vertical / 2;
    camera.bottom = -camera.top;
    camera.right = camera.top * aspect;
    camera.left = -camera.right;
    // Move the back of both wagons beyond the right edge of the angled camera.
    exitDistance = camera.right * horizontalScale + 3.5;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
    render();
  }

  function onMotionChange() {
    if (lost) return;
    snap();
    render();
  }

  function onContextLost() {
    lost = true;
    dispose();
    onUnavailable();
  }

  const observer = new ResizeObserver(resize);
  function dispose() {
    if (disposed) return;
    disposed = true;
    observer.disconnect();
    motion.removeEventListener("change", onMotionChange);
    canvas.removeEventListener("webglcontextlost", onContextLost);
    renderer.setAnimationLoop(null);
    yard.dispose();
    renderer.dispose();
    if (!lost) renderer.forceContextLoss();
    canvas.remove();
  }

  canvas.className = "yard-canvas";
  try {
    host.append(canvas);
    snap();
    resize();
    observer.observe(host);
    motion.addEventListener("change", onMotionChange);
    canvas.addEventListener("webglcontextlost", onContextLost);
  } catch {
    dispose();
    return null;
  }
  return { update, dispose };
}
