import { chromium, expect, test } from "@playwright/test";

const offlinePage = new URL("../dist/index.html", import.meta.url).href;
const cargoPage = `${offlinePage}#/data/parcel-train`;

async function load(page, wagon, count = 1) {
  for (let index = 0; index < count; index += 1) {
    await page.locator(`#load-${wagon}`).press("Enter");
  }
}

async function dispatch(page) {
  await page.locator("#check-cargo").press("Enter");
  await expect(page.getByRole("heading", { name: "装对啦，小车出发！" })).toBeVisible();
  await expect(page.locator("#next")).toBeFocused();
  await page.locator("#next").press("Enter");
}

test("小车送包裹在无 WebGL 的窄屏离线环境中可示范、纠错、通关和重玩", async ({ page, context }) => {
  await context.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...options) {
      return kind === "webgl2" ? null : getContext.call(this, kind, ...options);
    };
  });
  await context.setOffline(true);
  await page.setViewportSize({ width: 280, height: 760 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(cargoPage);

  await expect(page.locator(".cargo-yard")).toHaveAttribute("data-renderer", "2d");
  await expect(page.locator(".yard-flat .yard-parcel")).toHaveCount(1);
  const art = await page.locator(".yard-flat img").evaluateAll(async (images) => Promise.all(images.map(async (image) => {
    await image.decode();
    return new URL(image.src).pathname.split("/").at(-1);
  })));
  expect(art).toEqual(["cargo-wagon.webp", "cargo-parcel.webp", "cargo-wagon.webp"]);
  await expect(page.locator(".game-page")).toHaveCSS("background-image", /cargo-station\.webp/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(280);
  await page.getByRole("button", { name: "声音", exact: true }).press("Enter");
  await load(page, "green");
  await expect(page.locator("#practice")).toBeFocused();
  await page.locator("#practice").press("Enter");

  await load(page, "green", 5);
  const greenParcels = page.locator('.yard-flat-wagon[data-wagon="green"] .yard-parcel');
  await expect(greenParcels).toHaveCount(5);
  expect(await greenParcels.evaluateAll((parcels) => {
    const boxes = parcels.map((parcel) => parcel.getBoundingClientRect());
    return boxes.every((box, index) => box.width > 12 && box.top === boxes[0].top
      && (!index || boxes[index - 1].right <= box.left));
  })).toBe(true);
  await expect(page.locator("#load-gold")).toBeDisabled();
  for (let index = 0; index < 3; index += 1) {
    await page.locator("#unload-green").press("Enter");
  }
  await page.locator("#check-cargo").press("Enter");
  await expect(page.getByRole("group", { name: "绿车厢" })).toContainText("多了 1 件");
  await expect(page.getByRole("group", { name: "黄车厢" })).toContainText("还差 1 件");
  await page.locator("#unload-green").press("Enter");
  await load(page, "gold");
  await dispatch(page);

  await load(page, "green", 2);
  await load(page, "gold");
  await dispatch(page);

  await load(page, "green", 2);
  await load(page, "gold", 3);
  await expect(page.locator(".yard-flat .yard-parcel")).toHaveCount(5);
  await expect(page.locator("#load-green")).toBeDisabled();
  await expect(page.locator("#check-cargo")).toBeFocused();
  await dispatch(page);

  await expect(page.getByRole("heading", { name: "小车都出发啦！" })).toBeFocused();
  await page.locator("#restart").press("Enter");
  await expect(page.getByRole("group", { name: "绿车厢" })).toContainText("要装 2");
  await page.locator(".game-bar .back-button").press("Enter");
  await expect(page.locator("#game-parcel-train")).toBeFocused();
});

test("真实 WebGL 渲染包裹，失去图形上下文时继续用平面车厢", async () => {
  const browser = await chromium.launch({
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({ offline: true, reducedMotion: "reduce", viewport: { width: 360, height: 780 } });
    const rendererRequests = [];
    page.on("request", (request) => {
      if (new URL(request.url()).pathname.endsWith("/cargo-renderer.js")) rendererRequests.push(request.url());
    });
    await page.goto(`${offlinePage}#/data/post-office`);
    await expect(page.getByRole("heading", { name: "跟着贴邮票" })).toBeVisible();
    expect(rendererRequests).toHaveLength(0);
    await page.goto(cargoPage);
    const yard = page.locator(".cargo-yard");
    await expect(yard).toHaveAttribute("data-renderer", "3d");

    expect(rendererRequests).toHaveLength(1);
    const viewport = page.locator(".yard-view");
    const before = await viewport.screenshot();
    await load(page, "green");
    await expect(page.locator("#practice")).toBeFocused();
    await expect.poll(async () => before.equals(await viewport.screenshot())).toBe(false);

    const contextWasAvailable = await page.locator(".yard-canvas").evaluate((canvas) => {
      const extension = canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context");
      extension?.loseContext();
      return Boolean(extension);
    });
    expect(contextWasAvailable).toBe(true);
    await expect(yard).toHaveAttribute("data-renderer", "2d");
    await expect(page.locator(".yard-canvas")).toHaveCount(0);
    await expect(page.locator(".yard-flat .yard-parcel")).toHaveCount(2);
    await expect(page.locator(".yard-flat .yard-wagon-art")).toHaveCount(2);

    await page.locator("#practice").press("Enter");
    await load(page, "green");
    await load(page, "gold");
    await dispatch(page);
    await page.locator(".game-bar .back-button").press("Enter");
    await expect(page.locator(".yard-canvas")).toHaveCount(0);
    await expect(page.locator("#game-parcel-train")).toBeFocused();
    await page.locator("#game-parcel-train").press("Enter");
    await expect(yard).toHaveAttribute("data-renderer", "3d");
    expect(rendererRequests).toHaveLength(1);

    await page.setViewportSize({ width: 1200, height: 1100 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await load(page, "green");
    await page.locator("#practice").press("Enter");
    await expect(page.getByRole("group", { name: "绿车厢" })).toContainText("要装 2");
    await load(page, "green", 2);
    await load(page, "gold");

    async function countWagonPixels() {
      const image = (await viewport.screenshot()).toString("base64");
      return page.evaluate(async (image) => {
        const screenshot = new Image();
        screenshot.src = "data:image/png;base64," + image;
        await screenshot.decode();
        const canvas = document.createElement("canvas");
        canvas.width = screenshot.width;
        canvas.height = screenshot.height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(screenshot, 0, 0);
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let count = 0;
        for (let offset = 0; offset < pixels.length; offset += 4) {
          const [red, green, blue] = pixels.subarray(offset, offset + 3);
          if (green < 175 && green > red + 10 && green > blue + 14) count += 1;
        }
        return count;
      }, image);
    }

    expect(await countWagonPixels()).toBeGreaterThan(25);
    await page.locator("#check-cargo").press("Enter");
    await expect(page.getByRole("heading", { name: "装对啦，小车出发！" })).toBeVisible();
    await expect.poll(countWagonPixels).toBe(0);
  } finally {
    await browser.close();
  }
});

test("取回最后一件包裹会播报空车厢并清除上一次纠错语音", async ({ page }) => {
  await page.addInitScript(() => {
    let current;
    window.cargoClips = [];
    window.Audio = class {
      constructor() { current = this; }
      pause() {}
      play() {
        window.cargoClips.push(new URL(this.src, location.href).pathname.split("/").at(-1));
        return Promise.resolve();
      }
    };
    window.finishCargoClip = () => current?.onended?.();
  });
  await page.goto(cargoPage);
  await load(page, "green");
  await page.locator("#practice").press("Enter");
  await load(page, "green");
  await page.locator("#check-cargo").press("Enter");
  await page.locator("#unload-green").press("Enter");

  await page.evaluate(() => {
    window.finishCargoClip();
    window.finishCargoClip();
  });
  const clips = await page.evaluate(() => window.cargoClips);
  expect(clips.at(-1)).toBe("cargo-zero.wav");
  expect(clips).not.toContain("cargo-retry.wav");
});
