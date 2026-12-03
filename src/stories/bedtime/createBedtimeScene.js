import {
  Color, DirectionalLight, Group, HemisphereLight, MathUtils, PerspectiveCamera,
  PointLight, Scene, Spherical, Vector3, WebGLRenderer,
} from "three";
import { beats, letterCue, pathCue, sceneChange, storySceneIndex } from "./story.js";
import { createEveningScenes } from "./storyEvening.js";
import { createShapes, makeAnimal, makeLantern, makeLetter, place } from "./storyModels.js";

function makePostOffice(shape, parent) {
  shape("box", parent, "#af765e", 0, -0.13, -0.1, 9.8, 0.26, 6.4);
  for (let index = -6; index <= 6; index += 1) {
    const color = ["#9d6957", "#b27d65", "#ba866a"][MathUtils.euclideanModulo(index, 3)];
    shape("box", parent, color, index * 0.745, -0.042, -0.15, 0.721, 0.091, 6.26);
  }
  shape("box", parent, "#ba967f", 0, 2.2, -2.86, 9.8, 4.43, 0.21);
  shape("box", parent, "#9e776e", -4.82, 2.2, -1.23, 0.21, 4.43, 3.36);
  shape("box", parent, "#6c4a4e", 0, 0.17, -2.69, 9.8, 0.32, 0.13);
  shape("box", parent, "#9d7164", 0, 1.17, -2.72, 9.8, 0.055, 0.12);

  // Door and service hatch on the left, desk and shelves on the right.
  shape("box", parent, "#694759", -2.88, 1.39, -2.64, 2.06, 2.79, 0.25);
  shape("box", parent, "#756483", -2.88, 1.35, -2.482, 1.76, 2.65, 0.035);
  shape("box", parent, "#483f61", -2.88, 1.76, -2.45, 1.46, 1.29, 0.03);
  shape("box", parent, "#e2ad78", -2.88, 1.16, -2.32, 1.64, 0.14, 0.33);
  shape("box", parent, "#6c4a4e", 2.34, 1.9, -2.52, 3.18, 0.14, 0.63);
  shape("box", parent, "#6c4a4e", 2.34, 2.64, -2.52, 3.18, 0.14, 0.63);
  for (const [index, color] of ["#826988", "#a47458", "#ad745e", "#81806d", "#907795", "#be8762"].entries()) {
    const height = 0.29 + (index % 3) * 0.09;
    shape("box", parent, color, 1.09 + index * 0.39, 1.98 + height / 2, -2.4, 0.25, height, 0.31);
  }
  for (let index = 0; index < 3; index += 1) {
    shape("box", parent, "#b2816c", 1.3 + index * 0.74, 2.88, -2.43, 0.52, 0.31, 0.39);
    shape("box", parent, "#e5be8c", 1.3 + index * 0.74, 2.88, -2.22, 0.14, 0.085, 0.027);
  }
  shape("cylinder", parent, "#d9a26c", -0.63, 2.77, -2.69, 0.55, 0.10, 0.55).rotation.x = Math.PI / 2;
  shape("box", parent, "#fff0c4", -0.63, 2.76, -2.61, 0.54, 0.34, 0.05);
  for (const side of [-1, 1]) {
    shape("box", parent, "#bd8a72", -0.63 + side * 0.13, 2.8, -2.576, 0.3, 0.024, 0.013).rotation.z = side * 0.49;
  }
  for (const x of [-1.48, 1.32]) {
    for (const z of [0.05, 1.27]) shape("box", parent, "#81564e", x, 0.49, z, 0.14, 0.98, 0.14);
  }
  shape("box", parent, "#ca9471", -0.08, 0.99, 0.65, 3.28, 0.18, 1.53);
  shape("box", parent, "#a8735c", -0.08, 0.815, 1.28, 3.0, 0.23, 0.11);
  shape("oval", parent, "#936e76", 0.35, 0.02, 1.76, 2.72, 0.027, 1.18);
  shape("cylinder", parent, "#ad7957", 1.05, 1.13, 0.55, 0.18, 0.105, 0.18);
  shape("cylinder", parent, "#ad7957", 1.05, 1.43, 0.55, 0.035, 0.54, 0.035);
  shape("cone", parent, "#eaba83", 1.05, 1.67, 0.55, 0.35, 0.33, 0.35);
  const flame = shape("oval", parent, "#ffdda3", 1.05, 1.6, 0.55, 0.135, 0.085, 0.135, true);
  const light = place(parent, new PointLight("#ffc795", 4.8, 6, 2), 1.05, 1.61, 0.71);
  return { flame, light };
}

function makeForest(shape, parent) {
  shape("box", parent, "#413f58", 0, -0.24, -0.8, 42, 0.35, 30);
  const road = shape("oval", parent, "#796577", 0.4, -0.064, 0.9, 9.8, 0.047, 1.04);
  road.rotation.y = -0.24;
  for (const [index, x, z, width, height] of [
    [0, -8, -7, 7, 1.6], [1, 4, -9, 8, 2.2], [2, 13, -12, 8, 3.3],
  ]) {
    shape("oval", parent, ["#54506f", "#504d70", "#434463"][index], x, -0.35, z, width, height, 3.1);
  }

  const house = place(parent, new Group(), -3.45, 0, -1.92);
  house.rotation.y = 0.14;
  shape("box", house, "#806075", 0, 1.05, 0, 3.1, 2.1, 1.7);
  for (const side of [-1, 1]) {
    shape("box", house, "#594755", side * 0.81, 2.29, 0, 1.98, 0.22, 2.05).rotation.z = -side * 0.45;
  }
  shape("box", house, "#594757", -0.63, 0.77, 0.89, 0.76, 1.56, 0.09);
  shape("box", house, "#634759", 0.67, 1.27, 0.91, 1.1, 0.77, 0.1);
  shape("box", house, "#f1bc85", 0.67, 1.27, 0.97, 0.94, 0.61, 0.025, true);
  shape("box", house, "#634759", 0.67, 1.27, 1.0, 0.044, 0.66, 0.025);
  shape("box", house, "#634759", 0.67, 1.27, 1.0, 0.99, 0.045, 0.025);
  place(house, new PointLight("#f8b483", 8, 5, 2), 0.65, 1.1, 1.47);

  const trees = [
    [-6.3, -2.8, 1.17], [-5.6, -4.1, 1.35], [-2.83, -5.2, 1.08], [-1.5, -4.3, 1.2],
    [1.6, -4.7, 1.25], [3.8, -3.4, 1.42], [5.6, -2.3, 1.2], [7, -3.0, 1.45],
    [7.6, 0.7, 0.83], [-6.8, 1.0, 1.04], [9.1, -5.0, 1.35], [5.6, -6.0, 1.12],
  ];
  trees.forEach(([x, z, size], index) => {
    const tree = place(parent, new Group(), x, 0, z);
    tree.scale.setScalar(size);
    shape("cylinder", tree, "#634f64", 0, 0.55, 0, 0.13, 1.1, 0.13);
    const color = ["#535067", "#605774", "#574d67"][index % 3];
    shape("cone", tree, color, 0, 1.23, 0, 0.77, 1.51, 0.71);
    shape("cone", tree, color, 0, 1.97, 0, 0.58, 1.33, 0.59);
    shape("cone", tree, color, 0, 2.62, 0, 0.36, 1.12, 0.41);
  });
  for (let index = 0; index < 22; index += 1) {
    const x = -7.5 + index * 0.74;
    const z = index % 2 ? -0.55 + Math.sin(index) * 0.85 : 2.6 + Math.cos(index) * 0.68;
    shape("oval", parent, index % 3 ? "#57586c" : "#756379", x, 0.02, z, 0.18, 0.125, 0.14);
  }
  shape("disk", parent, "#fbe2bb", 2.5, 5.3, -14, 0.67, 0.67, 1, true);
  for (let index = 0; index < 24; index += 1) {
    const x = -16 + index * 1.22;
    const y = 3.1 + (index % 5) * 0.62 + Math.sin(index * 13) * 0.32;
    const size = index % 4 === 0 ? 0.041 : 0.022;
    shape("disk", parent, "#e2cbd0", x, y, -15, size, size, 1, true);
  }
}

const ease = (time, start, end) => MathUtils.smoothstep(time, start, end);
const letterIn = new Vector3(-2.62, 1.06, -1.38);
const letterDesk = new Vector3(-0.64, 1.17, 0.91);
const letterBag = new Vector3(-0.66, 0.75, 1.32);
const wideInside = new Vector3(1.6, 3.06, 8.9);
const insideFocus = new Vector3(-0.41, 1.23, -0.47);
const foxBesideDesk = new Vector3(2.52, 0, 0.46);
const wideOutside = new Vector3(1.3, 2.69, 9.25);
const outsideFocus = new Vector3(0.05, 1.36, -0.35);
const closeOffset = new Vector3(0, 0, 1.68);

export function createBedtimeScene(canvas, viewport, onContextLost) {
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, alpha: false, antialias: true, powerPreference: "low-power" });
  } catch {
    return null;
  }

  const scene = new Scene();
  const camera = new PerspectiveCamera(38, 16 / 9, 0.1, 70);
  const { shape, dispose: disposeShapes } = createShapes();
  const room = place(scene, new Group(), 0, 0, 0);
  const forest = place(scene, new Group(), 0, 0, 0);
  const interiorSky = new Color("#5a495d");
  const exteriorSky = new Color("#373355");
  const nightSky = new Color("#25283b");
  const backdrop = new Color();
  const fill = new HemisphereLight("#fee1ba", "#806681", 2.1);
  const key = place(scene, new DirectionalLight("#ffd7a0", 2.1), -3, 7, 5);
  scene.add(fill);
  const nightFill = new Color("#bab9ef");
  const nightKey = new Color("#cac0fc");
  const warmFill = fill.color.clone();
  const warmKey = key.color.clone();

  const deskLamp = makePostOffice(shape, room);
  makeForest(shape, forest);
  const rabbit = makeAnimal(shape, room, "rabbit");
  rabbit.root.position.set(-2.83, 0.25, -1.98);
  rabbit.root.scale.setScalar(0.79);
  const fox = makeAnimal(shape, scene, "fox");
  const bag = place(fox.body, new Group(), -0.315, 0.68, 0.28);
  shape("oval", bag, "#987055", 0, 0, 0, 0.275, 0.239, 0.14);
  shape("oval", bag, "#c19b6f", 0.008, 0.08, 0.085, 0.24, 0.117, 0.072);
  shape("oval", bag, "#e4b986", 0.018, 0.028, 0.15, 0.046, 0.046, 0.018);
  const letter = makeLetter(shape, scene);
  const { lantern, glow: lanternGlow } = makeLantern(shape, scene);
  const lanternLight = place(lantern, new PointLight("#ffc68b", 1.8, 3.5, 2), 0, -0.25, 0.17);
  const focus = new Vector3();
  const evening = createEveningScenes({ shape, scene, room, camera, focus, fox, bag, letter, lantern, lanternLight, lanternGlow, deskLamp });

  const close = new Vector3();
  const orbit = new Spherical();
  const offset = new Vector3();
  const lanternHand = new Vector3();
  const envelopePocket = new Vector3();
  let currentTime = 0;
  let yaw = 0;
  let pitch = 0;

  function renderOpening(time, goingOut) {
    const letterTime = time - letterCue;
    const lanternTime = time - sceneChange;
    const pathTime = time - pathCue;
    const step = ease(time, pathCue - 0.2, beats.bridge.start);
    const stride = Math.sin(step * Math.PI * 12);
    const lifted = ease(lanternTime, 2.0, 3.75);
    const walking = ease(pathTime, 0, 1.1) * (1 - ease(time, beats.bridge.start - 1.4, beats.bridge.start));
    rabbit.root.position.y = 0.25 - Math.sin(ease(time, 1.8, 4.1) * Math.PI * 2) * 0.075;
    rabbit.arms[1].rotation.x = -ease(letterTime, 0, 1.1) * (1 - ease(letterTime, 1.7, 3.15));
    if (goingOut) {
      fox.root.position.set(-0.345 + step * 4.6, 0, 0.87 + step * 0.16);
    } else {
      fox.root.position.copy(foxBesideDesk);
    }
    fox.root.rotation.y = goingOut ? ease(pathTime, -1, 1.1) * 1.08 : -0.53;
    fox.head.rotation.z = 0;
    fox.head.rotation.y = goingOut ? -0.13 : -0.17 + ease(letterTime, 0, 3.2) * 0.24;
    fox.head.rotation.x = goingOut ? 0.14 * lifted : 0.13 * ease(letterTime, 1.2, 3.2);
    fox.body.position.y = Math.abs(stride) * walking * 0.045;
    fox.legs.forEach((leg, index) => {
      leg.rotation.x = stride * walking * (index === 0 ? -0.46 : 0.46);
    });
    fox.arms[0].rotation.x = stride * walking * 0.29;
    fox.arms[1].rotation.x = -lifted * 1.42 + stride * walking * 0.11;
    fox.tail.rotation.z = 1.04 + stride * walking * 0.10;

    if (goingOut) {
      const tuck = ease(lanternTime, 0.45, 1.98);
      bag.localToWorld(envelopePocket.set(-0.015, 0.13, 0.14));
      letter.position.copy(letterBag).lerp(envelopePocket, tuck);
      letter.scale.setScalar(1 - tuck * 0.42);
      letter.rotation.set(0, fox.root.rotation.y, 0.07);
      fox.arms[1].localToWorld(lanternHand.set(0, -0.34, 0.03));
      lantern.position.set(0.02, 0.45, 1.42).lerp(lanternHand, lifted);
      lantern.rotation.z = stride * walking * 0.13;

      const reveal = ease(time, sceneChange, pathCue - 0.45);
      camera.position.copy(close.copy(letterBag).add(closeOffset)).lerp(wideOutside, reveal);
      camera.position.x += step * 1.28;
      focus.copy(letterBag).lerp(outsideFocus, reveal);
      focus.x += step * 2.35;
    } else {
      const delivery = ease(letterTime, 1.1, 3.2);
      const showStamp = ease(time, letterCue + 3.6, sceneChange - 0.5);
      letter.position.copy(letterIn).lerp(letterDesk, delivery);
      letter.position.y += Math.sin(delivery * Math.PI) * 0.22 + showStamp * 0.12;
      letter.rotation.set(-1.05 * delivery * (1 - showStamp), 0, 0.07);
      letter.scale.setScalar(1);

      camera.position.copy(wideInside).lerp(close.copy(letter.position).add(closeOffset), showStamp);
      focus.copy(insideFocus).lerp(letter.position, showStamp);
    }

  }

  function render(time) {
    currentTime = time;
    const sceneIndex = storySceneIndex(time);
    const inside = sceneIndex === 0 || sceneIndex === 4;
    room.visible = inside;
    forest.visible = sceneIndex === 1;
    rabbit.root.visible = sceneIndex === 0;
    bag.visible = sceneIndex > 0;
    letter.visible = sceneIndex < 4 && time >= letterCue;
    lantern.visible = sceneIndex > 0;
    const darkness = evening.render(time, sceneIndex);
    if (sceneIndex < 2) renderOpening(time, sceneIndex === 1);
    if (yaw || pitch) {
      orbit.setFromVector3(offset.subVectors(camera.position, focus));
      orbit.theta += yaw;
      orbit.phi += pitch;
      camera.position.setFromSpherical(orbit.makeSafe()).add(focus);
    }
    camera.lookAt(focus);

    scene.background = backdrop.copy(inside ? interiorSky : exteriorSky).lerp(nightSky, darkness);
    fill.color.copy(inside ? warmFill : nightFill).lerp(nightFill, darkness);
    fill.intensity = inside ? MathUtils.lerp(1.84, 0.48, darkness) : 1.50;
    key.color.copy(inside ? warmKey : nightKey).lerp(nightKey, darkness);
    key.intensity = inside ? MathUtils.lerp(1.62, 0.24, darkness) : 1.1;
    renderer.render(scene, camera);
  }

  function resize() {
    const { width, height } = viewport.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Keep the characters in frame on portrait screens while using the whole viewport.
    const portraitScale = Math.max(1, 1.22 / camera.aspect);
    camera.fov = MathUtils.radToDeg(2 * Math.atan(Math.tan(MathUtils.degToRad(19)) * portraitScale));
    camera.updateProjectionMatrix();
    render(currentTime);
  }

  function handleContextLost(event) {
    event.preventDefault();
    onContextLost();
  }

  const observer = new ResizeObserver(resize);
  observer.observe(viewport);
  canvas.addEventListener("webglcontextlost", handleContextLost);
  resize();

  return {
    render,
    setView(view) {
      yaw = view.yaw;
      pitch = view.pitch;
      if (camera.zoom !== view.zoom) {
        camera.zoom = view.zoom;
        camera.updateProjectionMatrix();
      }
      render(currentTime);
    },
    dispose() {
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      disposeShapes();
      renderer.dispose();
    },
  };
}
