import { assetUrl } from "../../shared/assetUrl.js";

let pending;

export function loadSceneRenderer(exportName) {
  if (import.meta.env.DEV) {
    return import("./sceneRenderers.js").then((module) => module[exportName], () => null);
  }
  if (!pending) {
    // A classic script can load beside the game from either HTTP or file://.
    pending = new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = assetUrl("cargo-renderer-v2.js");

      function finish(renderers) {
        script.remove();
        if (!renderers) pending = null;
        resolve(renderers);
      }

      script.onload = () => finish(globalThis.ForestCargo3D);
      script.onerror = () => finish(null);
      document.head.append(script);
    });
  }
  return pending.then((renderers) => renderers?.[exportName] ?? null);
}
