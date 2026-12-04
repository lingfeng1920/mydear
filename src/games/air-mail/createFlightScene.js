import {
  BoxGeometry, DirectionalLight, Group, HemisphereLight, Mesh, MeshStandardMaterial,
  OrthographicCamera, PlaneGeometry, Scene, Vector3, WebGLRenderer,
} from "three";
import airplane from "/assets/game-scene/flight-plane.webp?inline";
import mailbox from "/assets/game-scene/flight-mailbox.webp?inline";
import trees from "/assets/game-scene/flight-trees.webp?inline";
import pond from "/assets/game-scene/flight-pond.webp?inline";
import envelopeArt from "/assets/game-scene/stamp-envelope.webp?inline";
import { loadSceneArt, sceneArtMaterial } from "../shared/sceneArt.js";
import { createFlightQueue } from "./flightQueue.js";
import { isBlocked, isMailbox, routes } from "./routes.js";

const largestBoard = Math.max(...routes.map(({ size }) => size));
const cameraHeight = 8;
const cameraDepth = 5;
const depthScale = Math.hypot(cameraHeight, cameraDepth) / cameraHeight;
const flightDuration = 420;

function tileCenter(index, size) {
  const center = (size - 1) / 2;
  return new Vector3(index % size - center, 0, (Math.floor(index / size) - center) * depthScale);
}

function buildMap(scene, camera, art) {
  const materials = new Map();
  const illustrations = Object.fromEntries(Object.entries(art).map(([name, image]) => [name, sceneArtMaterial(image)]));
  const pad = new BoxGeometry(.94, .14, 1.06);
  const cutout = new PlaneGeometry(1, 1);

  function ground(parent, color) {
    if (!materials.has(color)) materials.set(color, new MeshStandardMaterial({ color, roughness: .76 }));
    const mesh = new Mesh(pad, materials.get(color));
    mesh.position.y = -.08;
    parent.add(mesh);
  }

  function marker(parent, name, width, height, y, z = 0) {
    const mesh = new Mesh(cutout, illustrations[name]);
    mesh.position.set(0, y, z);
    mesh.scale.set(width, height, 1);
    mesh.quaternion.copy(camera.quaternion);
    parent.add(mesh);
    return mesh;
  }

  const map = Array.from({ length: largestBoard ** 2 }, (_, index) => {
    const tile = new Group();
    scene.add(tile);

    const grass = new Group();
    const path = new Group();
    const water = new Group();
    tile.add(grass, path, water);
    ground(grass, index % 2 ? 0x76a37b : 0x84ae7d);
    ground(path, index % 2 ? 0xe7c78d : 0xf0d5a1);
    ground(water, index % 2 ? 0x579db3 : 0x67a9bc);
    marker(grass, "trees", .82, .82, .25, .10);
    marker(water, "pond", .85, .85, .17, .14);
    const station = marker(tile, "mailbox", .73, .73, .25, .12);
    const envelope = marker(tile, "envelope", .62, .28, .18, .13);
    return { group: tile, grass, path, station, envelope, water };
  });

  const plane = new Group();
  scene.add(plane);
  const aircraft = marker(plane, "airplane", .88, .88, 0);
  aircraft.rotation.set(-Math.PI / 2, 0, 0);
  aircraft.renderOrder = 1;
  illustrations.airplane.depthTest = false;

  function setTiles({ route, visited }, layoutChanged = false) {
    const taken = route.stops.slice(0, visited);
    map.forEach(({ group, grass, path, station, envelope, water }, index) => {
      group.visible = index < route.tiles.length;
      if (!group.visible) return;
      if (layoutChanged) group.position.copy(tileCenter(index, route.size));
      const tile = route.tiles[index];
      grass.visible = tile === "#";
      water.visible = tile === "~";
      path.visible = !isBlocked(tile);
      station.visible = isMailbox(tile);
      envelope.visible = tile === "P" && !taken.some(({ tile }) => tile === index);
    });
  }

  return {
    plane, setTiles,
    dispose() {
      pad.dispose();
      cutout.dispose();
      for (const material of materials.values()) material.dispose();
      for (const material of Object.values(illustrations)) {
        material.map.dispose();
        material.dispose();
      }
    },
  };
}

export async function prepareFlightScene() {
  const art = await loadSceneArt({ airplane, mailbox, trees, pond, envelope: envelopeArt });
  return (host, initial, onUnavailable) => createFlightScene(host, initial, onUnavailable, art);
}

function createFlightScene(host, initial, onUnavailable, art) {
  const canvas = document.createElement("canvas");
  let renderer;
  try {
    const context = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
    if (!context) return null;
    renderer = new WebGLRenderer({ canvas, context });
  } catch {
    return null;
  }

  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 25);
  function frameBoard(size) {
    const edge = size / (2 * .91);
    camera.left = camera.bottom = -edge;
    camera.right = camera.top = edge;
    camera.updateProjectionMatrix();
  }
  camera.position.set(0, cameraHeight, cameraDepth);
  camera.lookAt(0, 0, 0);
  scene.add(new HemisphereLight(0xfff3d8, 0x789999, 2.25));
  const sunlight = new DirectionalLight(0xffe1ba, 2.35);
  sunlight.position.set(-5, 7, 4);
  scene.add(sunlight);
  const { plane, setTiles, dispose: disposeMap } = buildMap(scene, camera, art);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let state = initial;
  let frameId = 0;
  let disposed = false;
  const flight = createFlightQueue(animateTo);

  function planePosition(index) {
    const target = tileCenter(index, state.route.size);
    target.y = .21;
    target.z += .17; // Align the aircraft with its tile despite the angled camera.
    return target;
  }

  function render() {
    renderer.render(scene, camera);
  }

  function stopMotion() {
    cancelAnimationFrame(frameId);
    frameId = 0;
  }

  function snap() {
    flight.clear();
    stopMotion();
    plane.position.copy(planePosition(state.position));
    plane.rotation.set(0, -state.bearing, 0);
    render();
  }

  function update(next) {
    const previous = state;
    state = next;
    if (previous.route !== state.route) {
      setTiles(state, true);
      frameBoard(state.route.size);
      snap();
      return;
    }
    if (previous.visited !== state.visited) setTiles(state);
    if (previous.position === state.position) return;

    if (motion.matches) snap();
    else flight.move(state);
  }

  function animateTo(next, finished) {
    const from = plane.position.clone();
    const target = planePosition(next.position);
    const { y: yaw, z: roll } = plane.rotation;
    const headingChange = -next.bearing - yaw;
    const turn = Math.atan2(Math.sin(headingChange), Math.cos(headingChange));
    const bank = Math.max(-.18, Math.min(.18, turn * .12));
    stopMotion();
    const start = performance.now();
    function animate(time) {
      const progress = Math.min(1, Math.max(0, (time - start) / flightDuration));
      const remaining = 1 - progress;
      plane.position.lerpVectors(from, target, 1 - remaining ** 2);
      plane.rotation.y = yaw + turn * (1 - remaining ** 3);
      plane.rotation.z = roll * remaining + bank * Math.sin(progress * Math.PI);
      render();
      if (progress < 1) frameId = requestAnimationFrame(animate);
      else {
        frameId = 0;
        finished();
      }
    }
    frameId = requestAnimationFrame(animate);
  }

  function resize() {
    const { clientWidth, clientHeight } = host;
    if (!clientWidth || !clientHeight) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    renderer.setSize(clientWidth, clientHeight, false);
    render();
  }

  function onContextLost() {
    dispose(true);
    onUnavailable();
  }

  const observer = new ResizeObserver(resize);
  function dispose(lost = false) {
    if (disposed) return;
    disposed = true;
    flight.clear();
    stopMotion();
    observer.disconnect();
    motion.removeEventListener("change", snap);
    canvas.removeEventListener("webglcontextlost", onContextLost);
    disposeMap();
    renderer.dispose();
    if (!lost) renderer.forceContextLoss();
    canvas.remove();
  }

  try {
    host.append(canvas);
    plane.rotation.y = -state.bearing;
    plane.position.copy(planePosition(initial.position));
    setTiles(initial, true);
    frameBoard(initial.route.size);
    resize();
    observer.observe(host);
    motion.addEventListener("change", snap);
    canvas.addEventListener("webglcontextlost", onContextLost);
  } catch {
    dispose();
    return null;
  }
  return { update, dispose };
}
