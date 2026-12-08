import {
  BoxGeometry, DirectionalLight, Group, HemisphereLight, Mesh,
  MeshStandardMaterial, OrthographicCamera, PlaneGeometry, Scene, Vector3, WebGLRenderer,
} from "three";
import wagonArt from "/assets/game-scene/cargo-wagon.webp?inline";
import parcelArt from "/assets/game-scene/cargo-parcel.webp?inline";
import { loadSceneArt, sceneArtMaterial } from "../shared/sceneArt.js";
import { capacity } from "./cargo.js";

const boxPositions = [
  [-.84, .82, .15], [0, .82, .15], [.84, .82, .15], [-.42, 1.53, -.39], [.42, 1.53, -.39],
];
const moveDuration = 320;
const departureDuration = 620;

function goldWagonArt(image) {
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext("2d");
  context.drawImage(image, 0, 0);
  context.globalCompositeOperation = "color";
  context.fillStyle = "#be8840";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.globalCompositeOperation = "destination-in";
  context.drawImage(image, 0, 0);
  return canvas;
}

function emptySlotArt() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d");
  context.beginPath();
  context.roundRect(8, 8, 112, 112, 12);
  context.fillStyle = "#fff7dd";
  context.fill();
  context.strokeStyle = "#27566b";
  context.lineWidth = 9;
  context.lineCap = "round";
  context.setLineDash([13, 13]);
  context.stroke();
  return canvas;
}

function buildYard(scene, camera, art) {
  const materials = new Map();
  const geometries = new Set();
  const wagonMaterials = [sceneArtMaterial(art.wagon), sceneArtMaterial(art.goldWagon)];
  const parcelMaterial = sceneArtMaterial(art.parcel);
  const slotMaterial = sceneArtMaterial(art.slot);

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

  const wagonFace = new PlaneGeometry(2.98, .66);
  const parcelFace = new PlaneGeometry(.67, .67);
  geometries.add(wagonFace);
  geometries.add(parcelFace);

  const cargo = wagonMaterials.map((material, wagonIndex) => {
    const wagon = new Group();
    wagon.position.x = wagonIndex === 0 ? -1.56 : 1.56;
    train.add(wagon);
    box(wagon, [2.76, .065, 1.09], 0xd8b386, 0, .63, 0);
    const side = new Mesh(wagonFace, material);
    side.position.set(0, .36, .56);
    wagon.add(side);

    return Array.from({ length: capacity }, (_, index) => {
      const parcelGroup = new Group();
      wagon.add(parcelGroup);
      const parcel = new Mesh(parcelFace, parcelMaterial);
      parcel.quaternion.copy(camera.quaternion);
      parcelGroup.add(parcel);
      parcelGroup.position.set(...boxPositions[index]);
      parcelGroup.visible = false;

      const slot = new Mesh(parcelFace, slotMaterial);
      slot.quaternion.copy(camera.quaternion);
      slot.position.set(...boxPositions[index]);
      wagon.add(slot);
      return { parcel: parcelGroup, slot };
    });
  });

  return {
    train,
    cargo,
    dispose() {
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials.values()) material.dispose();
      for (const material of [...wagonMaterials, parcelMaterial, slotMaterial]) {
        material.map.dispose();
        material.dispose();
      }
    },
  };
}

export async function prepareCargoScene() {
  const art = await loadSceneArt({ wagon: wagonArt, parcel: parcelArt });
  art.goldWagon = goldWagonArt(art.wagon);
  art.slot = emptySlotArt();
  return (host, initial, onUnavailable, onLayout) => createCargoScene(host, initial, onUnavailable, onLayout, art);
}

function createCargoScene(host, initial, onUnavailable, onLayout, art) {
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
  const yard = buildYard(scene, camera, art);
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

  function updateSlots() {
    yard.cargo.forEach((row, wagon) => row.forEach(({ slot }, index) => {
      slot.visible = !state.loaded[wagon].includes(index) && index < state.targets[wagon];
    }));
  }

  function snap() {
    renderer.setAnimationLoop(null);
    departure = null;
    parcelMoves.clear();
    yard.train.position.x = 0;
    yard.train.visible = !state.departing || motion.matches;
    updateSlots();
    yard.cargo.forEach((row, wagon) => row.forEach(({ parcel: object }, index) => {
      object.visible = state.loaded[wagon].includes(index);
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
    updateSlots();
    const start = performance.now();
    for (const [wagon, row] of yard.cargo.entries()) {
      row.forEach(({ parcel: object }, index) => {
        const wasLoaded = previous.loaded[wagon].includes(index);
        const isLoaded = next.loaded[wagon].includes(index);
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
    const vertical = Math.max(3.5, 7.05 / aspect);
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
    // Project the stationary slots into native button positions over the canvas.
    const point = new Vector3();
    const size = .75 * width / (camera.right - camera.left);
    onLayout(yard.cargo.map((row) => row.map(({ slot }) => {
      slot.getWorldPosition(point);
      point.x -= yard.train.position.x;
      point.project(camera);
      return { left: `${(point.x + 1) * 50}%`, top: `${(1 - point.y) * 50}%`, width: size, height: size };
    })));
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
