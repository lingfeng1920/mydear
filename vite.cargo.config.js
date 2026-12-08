import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    outDir: "dist/assets",
    emptyOutDir: false,
    copyPublicDir: false,
    license: { fileName: "THIRD_PARTY_CARGO_LICENSES.md" },
    lib: {
      entry: fileURLToPath(new URL("./src/games/shared/sceneRenderers.js", import.meta.url)),
      name: "ForestCargo3D",
      formats: ["iife"],
      fileName: () => "cargo-renderer-v2.js",
    },
  },
});
