import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const portableBuild = {
  name: "portable-build",
  apply: "build",
  generateBundle() {
    this.emitFile({
      type: "asset",
      fileName: "LICENSE",
      source: readFileSync(new URL("./LICENSE", import.meta.url)),
    });
  },
  transformIndexHtml: {
    order: "post",
    handler(html) {
      // The single build bundle can run directly from disk as a classic script.
      return html
        .replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/, '<script defer src="$1"></script>')
        .replace(/(<link rel="stylesheet") crossorigin(?= href=)/g, "$1");
    },
  },
};

export default defineConfig({
  base: "./",
  plugins: [react(), portableBuild],
  build: {
    license: { fileName: "THIRD_PARTY_LICENSES.md" },
    modulePreload: false,
    rolldownOptions: { output: { format: "iife", codeSplitting: false } },
  },
});
