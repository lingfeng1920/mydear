import {
  BoxGeometry, CircleGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, SphereGeometry, TorusGeometry,
} from "three";

export function place(parent, object, x, y, z) {
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

export function createShapes() {
  const materials = new Map();
  const geometries = {
    box: new BoxGeometry(1, 1, 1),
    oval: new SphereGeometry(1, 22, 14),
    cone: new CylinderGeometry(0.08, 1, 1, 9),
    cylinder: new CylinderGeometry(1, 1, 1, 16),
    disk: new CircleGeometry(1, 40),
    ring: new TorusGeometry(1, 0.1, 9, 32),
  };

  function shape(kind, parent, color, x, y, z, width, height, depth, glow = false) {
    const key = `${color}:${glow}`;
    if (!materials.has(key)) {
      materials.set(key, glow ? new MeshBasicMaterial({ color }) : new MeshStandardMaterial({ color, roughness: 0.87 }));
    }
    const mesh = place(parent, new Mesh(geometries[kind], materials.get(key)), x, y, z);
    mesh.scale.set(width, height, depth);
    return mesh;
  }

  function dispose() {
    for (const geometry of Object.values(geometries)) geometry.dispose();
    for (const material of materials.values()) material.dispose();
  }

  return { shape, dispose };
}

export function makeAnimal(shape, parent, species) {
  const fox = species === "fox";
  const root = place(parent, new Group(), 0, 0, 0);
  const body = place(root, new Group(), 0, 0, 0);
  const fur = fox ? "#e8894b" : "#d9b2a4";
  const cream = fox ? "#fff0d0" : "#ffeae0";
  const paws = fox ? "#613b40" : "#b68685";
  const face = "#35252d";
  shape("oval", body, fur, 0, 0.68, 0, 0.36, 0.49, 0.31);
  shape("oval", body, cream, 0, 0.7, 0.21, 0.25, 0.31, 0.15);
  const head = place(body, new Group(), 0, 1.19, 0.04);
  shape("oval", head, fur, 0, 0, 0, 0.43, 0.34, 0.36);
  for (const side of [-1, 1]) {
    const ear = place(head, new Group(), side * 0.27, 0.29, -0.035);
    ear.rotation.z = side * (fox ? -0.24 : -0.15);
    if (fox) {
      shape("cone", ear, fur, 0, 0.14, 0, 0.19, 0.45, 0.14);
      shape("cone", ear, paws, 0, 0.12, 0.095, 0.10, 0.31, 0.057);
    } else {
      shape("oval", ear, fur, 0, 0.24, 0, 0.115, 0.36, 0.103);
      shape("oval", ear, "#c37f89", 0, 0.27, 0.07, 0.058, 0.245, 0.049);
    }
    shape("oval", head, cream, side * 0.158, -0.103, 0.255, 0.225, 0.145, 0.125);
    shape("oval", head, face, side * 0.157, 0.038, 0.322, 0.032, 0.045, 0.02);
    shape("oval", head, "#fff6e2", side * 0.157 + 0.009, 0.051, 0.339, 0.01, 0.011, 0.007);
  }
  shape("oval", head, face, 0, -0.095, 0.397, 0.064, 0.037, 0.042);

  const arms = [-1, 1].map((side) => {
    const joint = place(body, new Group(), side * 0.28, 0.89, 0.07);
    joint.rotation.z = side * 0.28;
    shape("oval", joint, fur, 0, -0.15, 0, 0.106, 0.23, 0.11);
    shape("oval", joint, paws, 0, -0.315, 0.018, 0.101, 0.092, 0.105);
    return joint;
  });
  const legs = [-1, 1].map((side) => {
    const joint = place(root, new Group(), side * 0.16, 0.41, 0.01);
    shape("oval", joint, fur, 0, -0.12, 0, 0.125, 0.22, 0.131);
    shape("oval", joint, paws, 0, -0.315, 0.065, 0.143, 0.099, 0.18);
    return joint;
  });
  const tail = place(body, new Group(), 0, 0.55, -0.25);
  if (fox) {
    tail.rotation.set(-0.5, -0.19, 1.04);
    shape("oval", tail, fur, 0, 0.37, -0.1, 0.172, 0.47, 0.173);
    shape("oval", tail, cream, 0, 0.69, -0.1, 0.121, 0.16, 0.12);
    shape("oval", body, "#6b645d", 0, 0.99, 0, 0.29, 0.105, 0.27);
    shape("box", body, "#6b645d", -0.22, 0.79, 0.29, 0.16, 0.32, 0.065).rotation.z = -0.16;
  } else {
    shape("oval", tail, cream, 0, -0.08, -0.04, 0.15, 0.15, 0.15);
  }
  return { root, head, body, tail, arms, legs };
}

export function makeLetter(shape, parent) {
  const letter = place(parent, new Group(), 0, 0, 0);
  shape("box", letter, "#e4a982", 0, 0, 0, 0.66, 0.423, 0.054);
  shape("box", letter, "#fff0c5", 0, 0, 0.028, 0.63, 0.391, 0.01);
  for (const side of [-1, 1]) {
    shape("box", letter, "#e4bd9e", side * 0.157, 0.052, 0.037, 0.36, 0.016, 0.01).rotation.z = side * 0.48;
  }
  shape("box", letter, "#8875a2", 0.214, 0.101, 0.05, 0.143, 0.139, 0.018);
  shape("disk", letter, "#fff1ad", 0.212, 0.103, 0.062, 0.047, 0.047, 1, true);
  shape("disk", letter, "#8875a2", 0.233, 0.118, 0.065, 0.045, 0.045, 1, true);
  return letter;
}

export function makeLantern(shape, parent) {
  const lantern = place(parent, new Group(), 0, 0, 0);
  shape("ring", lantern, "#735242", 0, -0.045, 0, 0.09, 0.104, 0.1);
  const glow = shape("oval", lantern, "#ffd18a", 0, -0.235, 0, 0.114, 0.15, 0.113, true);
  shape("cone", lantern, "#a1674c", 0, -0.13, 0, 0.16, 0.083, 0.16);
  shape("cylinder", lantern, "#935d47", 0, -0.375, 0, 0.149, 0.055, 0.149);
  for (const [x, z] of [[-0.1, -0.1], [-0.1, 0.1], [0.1, -0.1], [0.1, 0.1]]) {
    shape("box", lantern, "#9c674d", x, -0.25, z, 0.021, 0.215, 0.021);
  }
  return { lantern, glow };
}
