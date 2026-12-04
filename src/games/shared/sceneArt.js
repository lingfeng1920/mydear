import { MeshBasicMaterial, SRGBColorSpace, Texture } from "three";

export async function loadSceneArt(sources) {
  const images = await Promise.all(Object.entries(sources).map(async ([name, source]) => {
    const image = new Image();
    image.src = source;
    await image.decode();
    return [name, image];
  }));
  return Object.fromEntries(images);
}

export function sceneArtMaterial(image) {
  const map = new Texture(image);
  map.colorSpace = SRGBColorSpace;
  map.needsUpdate = true;
  return new MeshBasicMaterial({ map, transparent: true, alphaTest: .15, toneMapped: false });
}
