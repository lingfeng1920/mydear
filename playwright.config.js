import { defineConfig } from "@playwright/test";

const port = 41731;
const origin = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests",
  use: { baseURL: origin },
  webServer: {
    command: `npm run preview -- --host 127.0.0.1 --port ${port} --strictPort --bypass-lock`,
    url: origin,
  },
});
