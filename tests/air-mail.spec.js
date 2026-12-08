import { chromium, expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { routes } from "../src/games/air-mail/routes.js";

const offlinePage = new URL("../dist/index.html", import.meta.url).href;
const gameRoute = "#/data/air-mail";
const offlineGame = `${offlinePage}${gameRoute}`;
const tile = (page, index) => page.locator(`#air-tile-${index}`);
const board = (page) => page.locator(".air-board");

test.use({ hasTouch: true });

async function keyboardRoute(page, keys) {
  for (const key of keys) {
    await page.locator('.air-tile[aria-current="location"]').press(`Arrow${key}`);
  }
}

// Search with stop order in the state so a route through a future mailbox cannot count.
function shortestFlight(route) {
  const queue = [{ index: route.start, visited: 0, keys: [] }];
  const seen = new Set([`${route.start}:0`]);
  const directions = [["Right", 1, 0], ["Left", -1, 0], ["Down", 0, 1], ["Up", 0, -1]];
  for (const { index, visited, keys } of queue) {
    if (visited === route.stops.length) return keys;
    for (const [key, dx, dy] of directions) {
      const x = index % route.size + dx;
      const y = Math.floor(index / route.size) + dy;
      if (x < 0 || x >= route.size || y < 0 || y >= route.size) continue;
      const next = y * route.size + x;
      if ("#~".includes(route.tiles[next])) continue;
      const stop = route.stops.findIndex(({ tile }) => tile === next);
      if (stop > visited) continue;
      const completed = visited + Number(stop === visited);
      const state = `${next}:${completed}`;
      if (seen.has(state)) continue;
      seen.add(state);
      queue.push({ index: next, visited: completed, keys: [...keys, key] });
    }
  }
  throw new Error(`No flight route for ${route.title}`);
}

async function followShortestFlight(page, route) {
  await tile(page, route.start).focus();
  for (const key of shortestFlight(route)) await page.keyboard.press(`Arrow${key}`);
}

async function nextLevel(page) {
  await expect(page.locator("#next")).toBeFocused();
  await page.locator("#next").press("Enter");
}

test("20 张地图均可按序通关，且每关最短航线都更长", () => {
  const steps = routes.map((route) => shortestFlight(route).length);
  expect(steps).toHaveLength(20);
  expect(steps[0]).toBe(4);
  expect(steps.at(-1)).toBe(26);
  steps.slice(1).forEach((length, index) => expect(length).toBeGreaterThan(steps[index]));
  expect(new Set(routes.map(({ tiles }) => tiles.join(""))).size).toBe(20);
  expect(routes.map(({ size }) => size)).toEqual([
    ...Array(4).fill(4), ...Array(6).fill(5), ...Array(10).fill(6),
  ]);
});

async function useFlatFlight(context) {
  await context.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...options) {
      return kind === "webgl2" ? null : getContext.call(this, kind, ...options);
    };
  });
  await context.setOffline(true);
}

test("平面飞机连续飞过格子，连点时从当前画面位置接着飞", async ({ page, context }) => {
  await useFlatFlight(context);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(offlineGame);
  await tile(page, 6).tap();
  await page.locator("#practice").press("Enter");

  const positions = await page.evaluate(async () => {
    const plane = document.querySelector(".air-flat-plane");
    const left = () => plane.getBoundingClientRect().left;
    const nextFrame = () => new Promise(requestAnimationFrame);
    const transition = () => plane.getAnimations().find((animation) => animation.transitionProperty === "transform");
    const start = left();
    document.querySelector("#air-tile-9").click();
    await nextFrame();
    const firstFlight = transition();
    firstFlight.pause();
    firstFlight.currentTime = 140;
    const midFlight = left();
    const firstTarget = document.querySelector("#air-tile-9").getBoundingClientRect().left;

    document.querySelector("#air-tile-10").click();
    await nextFrame();
    const secondFlight = transition();
    secondFlight.pause();
    secondFlight.currentTime = 0;
    const resumed = left();
    secondFlight.finish();
    const landed = left();
    return { start, midFlight, firstTarget, resumed, landed };
  });
  expect(positions.midFlight).toBeGreaterThan(positions.start);
  expect(positions.midFlight).toBeLessThan(positions.firstTarget);
  expect(positions.resumed).toBeCloseTo(positions.midFlight, 0);
  expect(positions.landed).toBeGreaterThan(positions.firstTarget);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await tile(page, 6).tap();
  const plane = board(page).locator(".air-flat-plane");
  await expect(board(page)).toHaveAttribute("data-position", "6");
  expect(await plane.evaluate((element) => element.getAnimations().length)).toBe(0);
  const [aircraft, destination] = await Promise.all([plane.boundingBox(), tile(page, 6).boundingBox()]);
  expect(aircraft.x + aircraft.width / 2).toBeCloseTo(destination.x + destination.width / 2, 0);
  expect(aircraft.y + aircraft.height / 2).toBeCloseTo(destination.y + destination.height / 2, 0);
});

test("连续转弯时飞机沿可飞格绕过树林", async ({ page, context }) => {
  await useFlatFlight(context);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(offlineGame);
  await tile(page, 6).tap();
  await page.locator("#practice").press("Enter");
  await followShortestFlight(page, routes[0]);
  await nextLevel(page);
  await expect(board(page)).toHaveAttribute("data-position", "4");

  const result = await page.evaluate(async () => {
    const plane = document.querySelector(".air-flat-plane");
    const tile = (index) => document.getElementById(`air-tile-${index}`);
    function center(element) {
      const bounds = element.getBoundingClientRect();
      return [bounds.x + bounds.width / 2, bounds.y + bounds.height / 2];
    }
    const [originX, originY] = center(tile(0));
    const [diagonalX, diagonalY] = center(tile(5));
    const deadline = performance.now() + 3500;
    let crossedTrees = false;
    const flight = new Promise((resolve) => {
      function sample(time) {
        const [planeX, planeY] = center(plane);
        const x = (planeX - originX) / (diagonalX - originX);
        const y = (planeY - originY) / (diagonalY - originY);
        if (x > .5 && x < 2.5 && y > .5 && y < 1.5) crossedTrees = true;
        const arrived = Math.abs(x - 3) < .05 && Math.abs(y - 1) < .05;
        if (arrived || time >= deadline) resolve({ arrived, crossedTrees });
        else requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    });
    for (const index of [0, 1, 2, 3, 7]) {
      tile(index).click();
      await new Promise((resolve) => setTimeout(resolve, 40));
    }
    return flight;
  });
  expect(result).toEqual({ arrived: true, crossedTrees: false });
  await expect(board(page)).toHaveAttribute("data-position", "7");
});

test("窄屏静音离线时，可以用触控和键盘走完 20 关", async ({ page, context }) => {
  await useFlatFlight(context);
  await page.setViewportSize({ width: 320, height: 780 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(offlineGame);
  await page.getByRole("button", { name: "声音" }).click();

  await expect(board(page)).toHaveAttribute("data-renderer", "2d");
  const demoArt = await board(page).locator(".air-tile-art").evaluateAll(async (images) => {
    await Promise.all(images.map((image) => image.decode()));
    return [...new Set(images.map((image) => new URL(image.src).pathname.split("/").at(-1)))];
  });
  expect(demoArt).toEqual(["flight-trees.webp", "flight-mailbox.webp"]);
  const aircraft = board(page).locator(".air-flat-plane img");
  await expect(aircraft).toHaveAttribute("src", /flight-plane\.webp$/);
  await aircraft.evaluate((image) => image.decode());
  await expect(tile(page, 6).locator(".air-tile-direction")).toHaveText("→");
  await expect(board(page).locator(".air-tile-direction")).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await tile(page, 6).tap();
  await expect(page.locator("#practice")).toBeFocused();
  await page.locator("#practice").press("Enter");
  await expect(page.getByRole("heading", { name: "转个弯，把信送到" })).toBeFocused();

  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "重听" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(tile(page, 8)).toBeFocused();
  await expect(tile(page, 8)).toHaveAccessibleDescription("可向右飞行，按对应方向键。");
  await tile(page, 2).click();
  await expect(board(page)).toHaveAttribute("data-position", "8");
  await expect(page.locator("#game-hint")).toContainText("一次飞一格");
  await page.keyboard.press("ArrowRight");
  await expect(tile(page, 9)).toBeFocused();
  await expect(tile(page, 9)).toHaveAccessibleDescription("可向左、右飞行，按对应方向键。");
  await expect(tile(page, 8).locator(".air-tile-direction")).toHaveText("←");
  await expect(tile(page, 10).locator(".air-tile-direction")).toHaveText("→");
  await keyboardRoute(page, ["Right", "Up", "Up"]);
  await nextLevel(page);

  await expect(page.getByRole("heading", { name: "绕过树林" })).toBeFocused();
  await tile(page, 5).tap();
  await expect(board(page)).toHaveAttribute("data-position", "4");
  await expect(page.locator("#game-hint")).toContainText("树林飞不过去");
  await keyboardRoute(page, ["Up", "Right", "Right", "Right", "Down"]);
  await nextLevel(page);

  await expect(page.getByRole("heading", { name: "先取信，再投递" })).toBeFocused();
  await keyboardRoute(page, ["Right", "Right", "Right"]);
  await expect(board(page)).toHaveAttribute("data-position", "10");
  await expect(tile(page, 2)).toHaveAttribute("data-target", "true");
  await keyboardRoute(page, ["Up", "Up"]);
  await expect(tile(page, 2)).toHaveAccessibleName(/已完成/);
  await expect(page.locator(".air-destination")).toContainText("邮筒");
  await keyboardRoute(page, ["Down", "Down", "Right"]);
  await nextLevel(page);

  await expect(page.getByRole("heading", { name: "按顺序送两站" })).toBeFocused();
  await keyboardRoute(page, ["Right", "Right"]);
  await expect(board(page)).toHaveAttribute("data-position", "13");
  await expect(page.locator(".air-destination")).toContainText("1 号邮筒");
  await keyboardRoute(page, ["Left", "Up", "Up", "Right", "Right", "Up", "Right"]);
  await expect(tile(page, 3)).toHaveAccessibleName(/已完成/);
  await expect(page.locator(".air-destination")).toContainText("2 号邮筒");
  await keyboardRoute(page, ["Left", "Down", "Down", "Down"]);
  await nextLevel(page);

  for (const [index, route] of routes.entries()) {
    if (index < 4) continue;
    await expect(page.locator(".game-progress")).toContainText(`第 ${index + 1} / 20 关`);
    await expect(board(page)).toHaveAttribute("data-size", String(route.size));
    if (index === 6) {
      const bank = route.start + route.size;
      const water = tile(page, bank + route.size);
      await tile(page, route.start).press("ArrowDown");
      await expect(tile(page, bank)).toBeFocused();
      await expect(water).toHaveAttribute("data-flyable", "false");
      await expect(water.locator(".air-tile-art")).toHaveAttribute("src", /flight-pond\.webp$/);
      expect(await water.locator(".air-tile-art").evaluate(async (pond) => {
        await pond.decode();
        return pond.naturalWidth;
      })).toBeGreaterThan(0);
      await expect(water.locator(".air-tile-direction")).toHaveCount(0);
      await expect(tile(page, bank)).toHaveAccessibleDescription("可向上、左飞行，按对应方向键。");
      await water.tap();
      await expect(page.locator("#game-hint")).toContainText("沿岸绕过去");
      await expect(board(page)).toHaveAttribute("data-position", String(bank));
      await page.keyboard.press("ArrowUp");
    }
    if (index === 19) {
      await expect(page.locator(".air-tile")).toHaveCount(36);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
      await expect(page.getByRole("button", { name: /4 号邮筒/ })).toBeVisible();
      await tile(page, route.start).press("ArrowLeft");
      await expect(board(page)).toHaveAttribute("data-position", String(route.start));
      await expect(page.locator(".air-destination")).toContainText("取信");
    }
    await followShortestFlight(page, route);
    await nextLevel(page);
  }
  await expect(page.locator(".game-progress")).toContainText("完成 20 关");
  await expect(page.getByRole("heading", { name: "森林里的信都送到啦！" })).toBeFocused();
  await page.locator("#restart").press("Enter");
  await expect(page.getByRole("heading", { name: "转个弯，把信送到" })).toBeFocused();
  await page.locator(".game-bar .back-button").press("Enter");
  await expect(page.locator("#game-air-mail")).toBeFocused();
  await page.locator("#game-air-mail").press("Enter");
  await expect(page.getByRole("heading", { name: "跟着小飞机飞一格" })).toBeFocused();
});

test("离线 WebGL 绘制新版插画，飞机移动和回退正常", async () => {
  const browser = await chromium.launch({
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({ offline: true, viewport: { width: 375, height: 840 } });
    await page.addInitScript(() => {
      window.uploadedArt = new Set();
      for (const method of ["texImage2D", "texSubImage2D"]) {
        const upload = WebGL2RenderingContext.prototype[method];
        WebGL2RenderingContext.prototype[method] = function (...args) {
          const result = upload.apply(this, args);
          const source = args.at(-1);
          if (source instanceof HTMLImageElement) window.uploadedArt.add(source.src);
          return result;
        };
      }
    });
    async function expectArt(names) {
      const sources = names.map((name) => {
        const bytes = readFileSync(new URL(`../public/assets/game-scene/${name}.webp`, import.meta.url));
        return `data:image/webp;base64,${bytes.toString("base64")}`;
      });
      await expect.poll(() => page.evaluate((art) => art.every((source) => window.uploadedArt.has(source)), sources)).toBe(true);
    }
    const renderers = [];
    page.on("request", (request) => {
      if (request.url().endsWith("/cargo-renderer-v2.js")) renderers.push(request.url());
    });
    await page.goto(`${offlinePage}#/data`);
    await expect(page.locator("#game-air-mail")).toBeVisible();
    expect(renderers).toHaveLength(0);
    await page.locator("#game-air-mail").click();
    await expect(board(page)).toHaveAttribute("data-renderer", "3d", { timeout: 12000 });
    await expectArt(["flight-plane", "flight-mailbox", "flight-trees"]);
    expect(renderers).toHaveLength(1);
    await tile(page, 6).click();
    await page.locator("#practice").click();

    const canvas = page.locator(".air-scene canvas");
    const before = await canvas.screenshot();
    await tile(page, 9).click();
    await expect(board(page)).toHaveAttribute("data-position", "9");
    await expect.poll(async () => before.equals(await canvas.screenshot())).toBe(false);
    await keyboardRoute(page, ["Right", "Up", "Up"]);
    await nextLevel(page);
    for (const route of routes.slice(1, 10)) {
      await followShortestFlight(page, route);
      await nextLevel(page);
    }
    await expectArt(["flight-pond", "stamp-envelope"]);
    await expect(board(page)).toHaveAttribute("data-size", "6");
    await expect(board(page)).toHaveAttribute("data-renderer", "3d");
    expect(await canvas.count()).toBe(1);
    const largeMap = await canvas.screenshot();
    const eleventh = routes[10];
    const [first, ...rest] = shortestFlight(eleventh);
    await tile(page, eleventh.start).press(`Arrow${first}`);
    await expect.poll(async () => largeMap.equals(await canvas.screenshot())).toBe(false);
    const current = page.locator('.air-tile[aria-current="location"]');
    const currentId = await current.getAttribute("id");
    expect(await canvas.evaluate((element) => {
      const extension = element.getContext("webgl2")?.getExtension("WEBGL_lose_context");
      extension?.loseContext();
      return Boolean(extension);
    })).toBe(true);
    await expect(board(page)).toHaveAttribute("data-renderer", "2d");
    await expect(canvas).toHaveCount(0);
    await expect(page.locator(`#${currentId}`)).toBeFocused();
    await expect(board(page).locator(".air-flat-plane img")).toHaveAttribute("src", /flight-plane\.webp$/);
    await keyboardRoute(page, rest);
    await nextLevel(page);

    await page.locator(".game-bar .back-button").click();
    await page.locator("#game-parcel-train").click();
    await expect(page.locator(".cargo-yard")).toHaveAttribute("data-renderer", "3d");
    await expectArt(["cargo-wagon", "cargo-parcel"]);
    expect(renderers).toHaveLength(1);
  } finally {
    await browser.close();
  }
});

test("菜单进入、重听、静音和返回共用邮局的本地语音", async ({ page, context }) => {
  await context.setOffline(true);
  await page.addInitScript(() => {
    const NativeAudio = window.Audio;
    window.airAudio = { played: [], paused: 0 };
    window.Audio = class extends NativeAudio {
      play() {
        window.airAudio.played.push(new URL(this.src).pathname.split("/").at(-1));
        return super.play();
      }
      pause() {
        window.airAudio.paused += 1;
        return super.pause();
      }
    };
  });
  const audio = () => page.evaluate(() => window.airAudio);
  await page.goto(`${offlinePage}#/data`);
  const demoRequest = page.waitForResponse((response) => response.ok() && response.url().includes("/air-demo.wav"));
  await page.locator("#game-air-mail").click();
  expect((await demoRequest).status()).toBe(200);
  await page.getByRole("button", { name: "重听" }).click();
  expect((await audio()).played).toEqual(["air-demo.wav", "air-demo.wav"]);
  await tile(page, 6).click();
  expect((await audio()).played.at(-1)).toBe("success.wav");
  await page.getByRole("button", { name: "声音" }).click();
  await page.locator("#practice").click();
  expect((await audio()).played.at(-1)).toBe("success.wav");
  await page.getByRole("button", { name: "声音" }).click();
  expect((await audio()).played.at(-1)).toBe("air-turn.wav");
  for (const route of routes.slice(0, 4)) {
    await followShortestFlight(page, route);
    await nextLevel(page);
  }
  expect((await audio()).played.at(-1)).toBe("air-next-1.wav");
  await followShortestFlight(page, routes[4]);
  expect((await audio()).played).toContain("air-next-2.wav");
  await nextLevel(page);
  expect((await audio()).played.at(-1)).toBe("air-collect-order.wav");
  for (const route of routes.slice(5, 16)) {
    if (route === routes[6]) {
      await tile(page, route.tiles.indexOf("~")).click();
      expect((await audio()).played.at(-1)).toBe("air-retry.wav");
    }
    await followShortestFlight(page, route);
    await nextLevel(page);
  }
  expect((await audio()).played).toEqual(expect.arrayContaining(["air-next-3.wav", "air-next-4.wav"]));
  const before = (await audio()).paused;
  await page.locator(".game-bar .back-button").click();
  expect((await audio()).paused).toBeGreaterThan(before);
});
