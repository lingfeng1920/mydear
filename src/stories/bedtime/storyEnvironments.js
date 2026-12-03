import { Group, PointLight } from "three";
import { place } from "./storyModels.js";

function tree(shape, scene, x, z, size, color) {
  const trunk = place(scene, new Group(), x, 0, z);
  trunk.scale.setScalar(size);
  shape("cylinder", trunk, "#63516a", 0, 0.42, 0, 0.14, 0.84, 0.14);
  shape("cone", trunk, color, 0, 1.2, 0, 0.81, 1.55, 0.75);
  shape("cone", trunk, color, 0, 2.03, 0, 0.62, 1.38, 0.61);
  shape("cone", trunk, color, 0, 2.79, 0, 0.38, 1.2, 0.39);
}

function nightBackdrop(shape, scene, moonHeight = 5) {
  shape("oval", scene, "#454461", -5, -0.24, -11, 10, 2.2, 3.3);
  shape("oval", scene, "#4e4968", 6, -0.26, -10, 8, 2.1, 4.1);
  shape("disk", scene, "#ffe4b8", -2, moonHeight, -16, 0.6, 0.6, 1, true);
  for (let index = 0; index < 22; index += 1) {
    const x = -12 + index * 1.2;
    const y = 3.05 + index % 5 * 0.67 + Math.cos(index * 7) * 0.36;
    const size = index % 4 ? 0.027 : 0.047;
    shape("disk", scene, "#e8d4da", x, y, -16, size, size, 1, true);
  }
}

export function makeBridge(shape, scene) {
  nightBackdrop(shape, scene, 3.25);
  for (const side of [-1, 1]) {
    shape("box", scene, "#4a485e", side * 6.6, -0.2, -1, 9.7, 0.4, 24);
    shape("oval", scene, "#786778", side * 4.4, 0.008, 0.73, 3.0, 0.024, 0.86);
    for (let index = 0; index < 4; index += 1) {
      const color = ["#53516e", "#5d5575", "#65607a"][index % 3];
      tree(shape, scene, side * (3.5 + index * 1.46), -3.7 - index % 2 * 1.9, 0.8 + index % 3 * 0.21, color);
      shape("oval", scene, "#676278", side * (2.06 + index * 0.56), 0.04, 1.74 + Math.sin(index * 2) * 0.56, 0.25, 0.15, 0.18);
    }
  }
  shape("box", scene, "#555c83", 0, -0.23, -2, 3.8, 0.19, 25);
  for (let index = 0; index < 13; index += 1) {
    shape("box", scene, "#706e9a", 0.65 * Math.cos(index * 1.6), -0.131, -6.5 + index * 0.94, 0.48 + index % 3 * 0.16, 0.008, 0.036);
  }
  const reflection = place(scene, new Group(), 0.25, -0.12, 2.27);
  reflection.rotation.x = -Math.PI / 2;
  for (let index = 0; index < 6; index += 1) {
    const width = Math.sin((index + 1) / 7 * Math.PI) * 0.58;
    shape("oval", reflection, index % 2 ? "#cfb0a7" : "#e4c6aa", 0, (index - 2.5) * 0.1, 0, width, 0.039, 0.012, true);
  }
  const ripple = shape("ring", scene, "#978eae", 0.22, -0.126, 2.28, 0.66, 0.37, 0.035);
  ripple.rotation.x = -Math.PI / 2;

  for (const z of [-0.02, 1.32]) {
    shape("box", scene, "#674c55", 0, 0.14, z, 4.86, 0.25, 0.14);
  }
  for (let index = 0; index < 16; index += 1) {
    const color = ["#a67c67", "#b48a70", "#977267"][index % 3];
    shape("box", scene, color, (index - 7.5) * 0.30, 0.25, 0.65, 0.286, 0.13, 1.56);
  }
  for (const x of [-2.32, -1.16, 0, 1.16, 2.32]) {
    shape("box", scene, "#8a645d", x, 0.67, -0.11, 0.12, 0.93, 0.14);
  }
  shape("box", scene, "#af846e", 0, 1.05, -0.11, 4.9, 0.13, 0.15);
  for (const x of [-2.35, 2.35]) shape("box", scene, "#8a645d", x, 0.55, 1.45, 0.16, 0.69, 0.16);
  const farWindow = place(scene, new Group(), 4.25, 0, -3.65);
  shape("box", farWindow, "#6a566d", 0, 0.62, 0, 1.45, 1.22, 1.04);
  shape("cone", farWindow, "#5a4d66", 0, 1.38, 0, 1.09, 0.73, 0.82);
  shape("box", farWindow, "#67546b", 0.13, 0.77, 0.54, 0.58, 0.45, 0.036);
  const windowGlow = shape("box", farWindow, "#f3c18f", 0.13, 0.77, 0.565, 0.5, 0.37, 0.025, true);
  return { reflection, ripple, windowGlow };
}

export function makeHedgehogHome(shape, scene) {
  nightBackdrop(shape, scene);
  shape("box", scene, "#4a485e", 0, -0.22, -0.8, 28, 0.43, 18);
  shape("oval", scene, "#796778", -0.8, 0.007, 0.6, 5.5, 0.027, 1.12).rotation.y = 0.13;
  tree(shape, scene, -3.7, -3.9, 1.22, "#5a5974");
  tree(shape, scene, -5.1, -3.6, 0.93, "#68607d");
  tree(shape, scene, 3.91, -3.01, 1.12, "#655976");
  tree(shape, scene, 4.8, -2, 0.81, "#6b607a");

  const house = place(scene, new Group(), 1.25, 0, -1.5);
  shape("box", house, "#a07979", 0, 1.1, 0, 3.62, 2.18, 1.84);
  shape("box", house, "#775569", 0, 0.16, 0.14, 3.67, 0.31, 1.7);
  for (const side of [-1, 1]) {
    shape("box", house, "#67546b", side * 0.97, 2.42, -0.04, 2.29, 0.25, 2.4).rotation.z = -side * 0.44;
  }
  shape("box", house, "#614a60", -0.23, 0.83, 0.96, 1.24, 1.66, 0.17);
  shape("box", house, "#af8a7b", -0.23, 0.10, 1.15, 1.4, 0.19, 0.5);
  const door = place(house, new Group(), -0.82, 0.13, 1.04);
  shape("box", door, "#866475", 0.56, 0.73, 0, 1.11, 1.47, 0.09);
  shape("oval", door, "#dfaf86", 0.95, 0.71, 0.062, 0.058, 0.06, 0.042);
  shape("box", house, "#684f61", 1.02, 1.19, 1.0, 0.91, 0.75, 0.1);
  shape("box", house, "#f3c08b", 1.02, 1.19, 1.06, 0.76, 0.58, 0.045, true);
  shape("box", house, "#846377", 1.02, 1.19, 1.096, 0.043, 0.62, 0.024);
  shape("box", house, "#846377", 1.02, 1.19, 1.096, 0.79, 0.043, 0.024);
  place(house, new PointLight("#ffca8e", 8, 5, 2), 0.92, 1.13, 1.5);
  for (const [x, z] of [[-2.95, 1.63], [-2.72, 1.5], [2.97, 0.27], [3.13, 0.54]]) {
    shape("oval", scene, "#6d667f", x, 0.076, z, 0.22, 0.11, 0.15);
  }
  return door;
}

export function makeHedgehog(shape, parent) {
  const root = place(parent, new Group(), 0, 0, 0);
  shape("oval", root, "#8c6780", 0, 0.64, -0.13, 0.51, 0.54, 0.41);
  for (const [x, y, z, angle] of [
    [-0.37, 0.9, -0.14, 0.58], [-0.22, 1.13, -0.13, 0.31], [0, 1.19, -0.16, 0],
    [0.23, 1.12, -0.13, -0.32], [0.4, 0.86, -0.14, -0.63],
  ]) {
    shape("cone", root, "#a07a8b", x, y, z, 0.16, 0.37, 0.15).rotation.z = angle;
  }
  shape("oval", root, "#d8ab94", 0, 0.43, 0.20, 0.35, 0.38, 0.24);
  const head = place(root, new Group(), 0, 0.82, 0.18);
  shape("oval", head, "#efc6a8", 0, 0, 0.03, 0.41, 0.34, 0.34);
  shape("oval", head, "#f3d1b3", 0, -0.11, 0.27, 0.205, 0.147, 0.19);
  shape("oval", head, "#483140", 0, -0.08, 0.433, 0.058, 0.042, 0.048);
  const eyes = [-1, 1].map((side) => {
    shape("oval", head, "#d7a097", side * 0.343, 0.14, 0.005, 0.115, 0.134, 0.085);
    shape("oval", head, "#d48f8d", side * 0.209, -0.109, 0.301, 0.063, 0.036, 0.022);
    shape("oval", root, "#a87777", side * 0.17, 0.075, 0.30, 0.143, 0.087, 0.174);
    return shape("oval", head, "#493743", side * 0.159, 0.013, 0.333, 0.034, 0.043, 0.023);
  });
  const paws = [-1, 1].map((side) => {
    const paw = place(root, new Group(), side * 0.31, 0.553, 0.31);
    paw.rotation.z = side * 0.23;
    shape("oval", paw, "#d8ab94", 0, -0.10, 0.018, 0.098, 0.176, 0.093);
    return paw;
  });
  return { root, head, eyes, paws };
}
