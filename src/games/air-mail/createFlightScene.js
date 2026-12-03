import {
  BoxGeometry, ConeGeometry, CylinderGeometry, DirectionalLight, Group, HemisphereLight,
  Mesh, MeshStandardMaterial, OrthographicCamera, Scene, SphereGeometry, Vector3, WebGLRenderer,
} from "three";
import { isBlocked, isMailbox, routes } from "./routes.js";

const largestBoard = Math.max(...routes.map(({ size }) => size));
const cameraHeight = 8;
const cameraDepth = 5;
const depthScale = Math.hypot(cameraHeight, cameraDepth) / cameraHeight;
const flightDuration = 240;

function tileCenter(index, size) {
  const center = (size - 1) / 2;
  return new Vector3(index % size - center, 0, (Math.floor(index / size) - center) * depthScale);
}

function buildMap(scene) {
  const materials = new Map();
  const geometries = new Set();

  function part(parent, geometry, color, x, y, z) {
    if (!materials.has(color)) materials.set(color, new MeshStandardMaterial({ color, roughness: .76 }));
    geometries.add(geometry);
    const mesh = new Mesh(geometry, materials.get(color));
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function box(parent, size, color, x = 0, y = 0, z = 0) {
    return part(parent, new BoxGeometry(...size), color, x, y, z);
  }

  const pad = new BoxGeometry(.94, .14, 1.06);
  const bark = new CylinderGeometry(.044, .063, .21, 7);
  const bough = new ConeGeometry(.2, .43, 7);
  const stone = new SphereGeometry(.07, 7, 5);
  const stationRoof = new CylinderGeometry(.17, .17, .32, 16);
  const ripple = new BoxGeometry(.23, .018, .035);
  const map = Array.from({ length: largestBoard ** 2 }, (_, index) => {
    const tile = new Group();
    scene.add(tile);

    const grass = new Group();
    const path = new Group();
    const station = new Group();
    const envelope = new Group();
    const water = new Group();
    tile.add(grass, path, station, envelope, water);

    part(grass, pad, index % 2 ? 0x76a37b : 0x84ae7d, 0, -.08, 0);
    for (const [x, z, scale] of [[-.18, -.12, 1], [.19, .10, .76]]) {
      const tree = new Group();
      tree.position.set(x, 0, z);
      tree.scale.setScalar(scale);
      grass.add(tree);
      part(tree, bark, 0x795d44, 0, .09, 0);
      part(tree, bough, 0x32684f, 0, .32, 0);
      part(tree, bough, 0x519665, 0, .48, 0).scale.setScalar(.8);
    }
    part(grass, stone, 0xe5c58a, -.31, .015, .3).scale.y = .5;
    part(path, pad, index % 2 ? 0xe7c78d : 0xf0d5a1, 0, -.08, 0);
    part(path, stone, 0xb2986f, 0, .008, 0).scale.set(.7, .18, .7);

    part(water, pad, index % 2 ? 0x579db3 : 0x67a9bc, 0, -.08, 0);
    part(water, ripple, 0xa5d7de, -.16, .003, -.22);
    part(water, ripple, 0x91c9d4, .16, .003, .15);
    part(water, ripple, 0x91c9d4, .07, .003, -.12).scale.x = .58;

    station.position.z = .12;
    box(station, [.16, .22, .15], 0x815443, 0, .10);
    box(station, [.44, .25, .31], 0xaf482b, 0, .27);
    part(station, stationRoof, 0xc35835, 0, .38, 0).rotation.z = Math.PI / 2;
    box(station, [.23, .075, .016], 0x5a302d, 0, .36, .158);
    box(station, [.2, .056, .024], 0xfff3ca, 0, .26, .16);

    box(envelope, [.49, .035, .28], 0xfff6d3, 0, .065);
    box(envelope, [.18, .009, .024], 0xae654f, -.076, .085, .025);
    box(envelope, [.075, .009, .075], 0xdc8653, .137, .087, -.057);
    envelope.rotation.y = -.16;
    return { group: tile, grass, path, station, envelope, water };
  });

  const plane = new Group();
  scene.add(plane);
  const body = part(plane, new SphereGeometry(1, 18, 12), 0xfff2ce, 0, 0, 0);
  body.scale.set(.101, .1, .34);
  const cockpit = part(plane, new SphereGeometry(1, 12, 8), 0x317685, 0, .068, -.08);
  cockpit.scale.set(.081, .074, .108);
  box(plane, [.61, .055, .21], 0xde6037, 0, .015, -.035);
  box(plane, [.30, .045, .105], 0xde6037, 0, .04, .24);
  box(plane, [.049, .11, .11], 0xe68a40, 0, .09, .237);
  part(plane, new SphereGeometry(.071, 10, 8), 0xd65232, 0, 0, -.295);
  box(plane, [.26, .033, .025], 0x71493f, 0, 0, -.354).rotation.z = .23;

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
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials.values()) material.dispose();
    },
  };
}

export function createFlightScene(host, initial, onUnavailable) {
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
  const { plane, setTiles, dispose: disposeMap } = buildMap(scene);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let state = initial;
  let frameId = 0;
  let disposed = false;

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
    stopMotion();
    plane.position.copy(planePosition(state.position));
    render();
  }

  function update(next) {
    const previous = state;
    state = next;
    if (previous.route !== state.route) {
      setTiles(state, true);
      frameBoard(state.route.size);
      plane.rotation.y = -Math.PI / 2;
      snap();
      return;
    }
    if (previous.visited !== state.visited) setTiles(state);
    if (previous.position === state.position) return;

    const before = planePosition(previous.position);
    const target = planePosition(state.position);
    plane.rotation.y = Math.atan2(before.x - target.x, before.z - target.z);
    if (motion.matches) {
      snap();
      return;
    }

    // Finish an interrupted hop on its tile before starting the next one.
    const from = frameId ? before : plane.position.clone();
    stopMotion();
    const start = performance.now();
    function animate(time) {
      const progress = Math.min(1, Math.max(0, (time - start) / flightDuration));
      plane.position.lerpVectors(from, target, 1 - (1 - progress) ** 2);
      plane.position.y += Math.sin(progress * Math.PI) * .12;
      render();
      frameId = progress < 1 ? requestAnimationFrame(animate) : 0;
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
    plane.rotation.y = -Math.PI / 2;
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
