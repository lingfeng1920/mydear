import { chromium, expect, test } from "@playwright/test";
import { beats, sceneChange, storyDuration } from "../src/stories/bedtime/story.js";

const offlineStory = new URL("../dist/index.html#/bedtime", import.meta.url).href;
const offlineShelf = new URL("../dist/index.html#/storybook", import.meta.url).href;
const audioOn = (page) => page.locator(".bedtime-story audio");
const progressOn = (page) => page.getByRole("progressbar", { name: "故事播放进度" });

test("从首页进入故事，暂停、继续与离页停播", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.getByRole("link", { name: /故事书/ }).click();
  await expect(page.getByRole("heading", { name: "故事书" })).toBeFocused();
  const book = page.getByRole("link", { name: "小狐狸送出最后一封晚安信" });
  await book.click();
  await expect(page.locator(".story-opening")).toBeVisible();
  await expect(page.getByRole("heading", { name: "小狐狸送出最后一封晚安信" })).toBeFocused();
  await expect(audioOn(page)).toHaveJSProperty("paused", true);

  await page.getByRole("button", { name: "开始听" }).click();
  await expect(page.locator(".story-opening")).toHaveCount(0);
  await expect(page.locator(".bedtime-stage")).toHaveJSProperty("clientWidth", await page.evaluate(() => innerWidth));
  await expect(page.locator(".bedtime-stage")).toHaveJSProperty("clientHeight", await page.evaluate(() => innerHeight));
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(await page.evaluate(() => innerHeight));
  await expect.poll(() => progressOn(page).evaluate((bar) => bar.value)).toBeGreaterThan(0.15);
  await page.getByRole("button", { name: "暂停" }).click();
  const stoppedTime = await audioOn(page).evaluate((audio) => audio.currentTime);
  await expect(progressOn(page)).toHaveJSProperty("value", stoppedTime);
  await expect(audioOn(page)).toHaveJSProperty("paused", true);
  await page.getByRole("button", { name: "声音" }).click();
  await expect(audioOn(page)).toHaveJSProperty("muted", true);
  await page.getByRole("button", { name: "继续播放" }).click();
  await expect.poll(() => progressOn(page).evaluate((bar) => bar.value)).toBeGreaterThan(stoppedTime + 0.15);
  await page.getByRole("button", { name: "声音" }).click();
  await expect(audioOn(page)).toHaveJSProperty("muted", false);

  const audio = await audioOn(page).elementHandle();
  await page.getByRole("link", { name: "回书架" }).click();
  await expect(book).toBeFocused();
  expect(await audio.evaluate((media) => media.paused)).toBe(true);
  await page.goBack();
  await expect(page.getByRole("button", { name: "开始听" })).toBeVisible();
  await page.getByRole("link", { name: "回书架" }).click();
  await page.getByRole("link", { name: "回首页" }).click();
  await expect(page.getByRole("link", { name: /故事书/ })).toBeFocused();
});

test("离线 3D 画面随真实旁白切幕，播完可重听", async () => {
  const browser = await chromium.launch({
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({ offline: true, hasTouch: true, viewport: { width: 768, height: 820 } });
    const stage = page.locator(".bedtime-stage");
    const canvas = stage.locator("canvas");
    const audio = audioOn(page);
    await page.goto(offlineStory);
    await expect(stage).toHaveAttribute("data-renderer", "3d");
    await expect.poll(() => audio.evaluate((media) => media.duration)).toBeCloseTo(storyDuration, 3);
    const sceneShot = () => page.screenshot({ clip: { x: 115, y: 145, width: 540, height: 410 } });
    const opening = await sceneShot();

    await page.getByRole("button", { name: "放大" }).click();
    expect((await sceneShot()).equals(opening)).toBe(false);
    await page.getByRole("button", { name: "视角复位" }).click();
    expect((await sceneShot()).equals(opening)).toBe(true);
    await page.getByRole("button", { name: "缩小" }).click();
    expect((await sceneShot()).equals(opening)).toBe(false);
    await page.getByRole("button", { name: "视角复位" }).click();

    await page.mouse.move(370, 370);
    await page.mouse.down();
    await page.mouse.move(465, 395, { steps: 6 });
    await page.mouse.up();
    expect((await sceneShot()).equals(opening)).toBe(false);
    await stage.press("Home");
    expect((await sceneShot()).equals(opening)).toBe(true);

    const session = await page.context().newCDPSession(page);
    const sendTouch = (type, touchPoints) => session.send("Input.dispatchTouchEvent", { type, touchPoints });
    await sendTouch("touchStart", [{ x: 330, y: 380, id: 1 }, { x: 430, y: 380, id: 2 }]);
    await sendTouch("touchMove", [{ x: 285, y: 380, id: 1 }, { x: 475, y: 380, id: 2 }]);
    await sendTouch("touchEnd", []);
    expect((await sceneShot()).equals(opening)).toBe(false);
    await page.getByRole("button", { name: "视角复位" }).click();
    expect((await sceneShot()).equals(opening)).toBe(true);
    await expect(audio).toHaveJSProperty("currentTime", 0);

    await page.getByRole("button", { name: "开始听" }).click();
    // Seek near the cue to keep the test short, then let the real audio cross it.
    await audio.evaluate((media, time) => { media.currentTime = time; }, sceneChange - 0.6);
    await expect(page.getByRole("heading", { name: "邮局收信" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "提灯出门" })).toBeVisible();
    await expect(page.getByText(/提起了门边的小灯笼/)).toBeVisible();

    let lastShot = opening;
    for (const [time, heading, line] of [
      [beats.bridge.reflect, "走过木桥", /水里的月亮/],
      [beats.delivery.open + 0.65, "晚安信送到了", /小心地打开/],
      [beats.home.hang + 0.7, "森林邮局打烊", /把灯笼挂回门边/],
    ]) {
      await audio.evaluate((media, time) => { media.currentTime = time; }, time);
      await expect(page.getByRole("heading", { name: heading })).toBeVisible();
      await expect(page.getByText(line)).toBeVisible();
      await expect(stage).toHaveAttribute("data-renderer", "3d");
      const shot = await sceneShot();
      expect(shot.equals(lastShot)).toBe(false);
      lastShot = shot;
    }

    // Freeze the audio clock so both delivery snapshots use the same pose.
    await audio.evaluate((media, time) => {
      media.pause();
      media.currentTime = time;
    }, beats.delivery.hold);
    await expect(page.getByRole("heading", { name: "晚安信送到了" })).toBeVisible();
    const delivery = await sceneShot();
    await audio.evaluate((media, time) => { media.currentTime = time; }, beats.bridge.cross + 0.3);
    await expect(page.getByRole("heading", { name: "走过木桥" })).toBeVisible();
    await audio.evaluate((media, time) => { media.currentTime = time; }, beats.delivery.hold);
    await expect(page.getByRole("heading", { name: "晚安信送到了" })).toBeVisible();
    expect((await sceneShot()).equals(delivery)).toBe(true);

    await audio.evaluate((media, time) => { media.currentTime = time; }, beats.home.goodnight);
    await expect(page.getByText(/夜已经深了/)).toBeVisible();
    expect((await sceneShot()).equals(lastShot)).toBe(false);
    await canvas.evaluate((canvas) => {
      canvas.getContext("webgl2").getExtension("WEBGL_lose_context").loseContext();
    });
    await expect(stage).toHaveAttribute("data-renderer", "still");
    await expect(page.getByRole("group", { name: "场景视角" })).toHaveCount(0);
    await expect(stage.locator("img")).toHaveAttribute("src", /post-office-night\.jpg$/);
    await expect.poll(() => stage.locator("img").evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);

    await audio.evaluate((media, time) => { media.currentTime = time; }, storyDuration - 0.4);
    await audio.evaluate((media) => media.play());
    await expect(page.getByText("故事结束")).toBeVisible();
    await expect(progressOn(page)).toHaveJSProperty("value", storyDuration);
    await page.getByRole("button", { name: "再听一遍" }).click();
    await expect(page.getByRole("heading", { name: "邮局收信" })).toBeVisible();
    await expect.poll(() => audio.evaluate((media) => media.currentTime)).toBeLessThan(3);
  } finally {
    await browser.close();
  }
});

test("减少动态效果时可在窄屏离线继续听故事", async ({ page, context }) => {
  await context.setOffline(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto(offlineShelf);
  await page.getByRole("link", { name: "小狐狸送出最后一封晚安信" }).click();
  await expect(page.locator(".story-opening")).toHaveCount(0);
  const stage = page.locator(".bedtime-stage");
  await expect(stage).toHaveAttribute("data-renderer", "still");
  await expect.poll(() => stage.locator("img").evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole("button", { name: "开始听" }).click();
  await expect.poll(() => progressOn(page).evaluate((bar) => bar.value)).toBeGreaterThan(0.15);
  for (const [time, file] of [
    [beats.bridge.start, "moonlit-bridge"],
    [beats.delivery.start, "goodnight-delivery"],
    [beats.home.start, "post-office-return"],
    [beats.home.closed, "post-office-night"],
  ]) {
    await audioOn(page).evaluate((media, time) => { media.currentTime = time + 0.1; }, time);
    await expect(stage.locator("img")).toHaveAttribute("src", new RegExp(`${file}\\.jpg$`));
    await expect.poll(() => stage.locator("img").evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  }
});

test("旁白读取失败时，字幕和进度继续播放", async ({ page }) => {
  await page.route("**/goodnight-letter.wav", (route) => route.abort());
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#/bedtime");
  await page.getByRole("button", { name: "开始看" }).click();
  await expect.poll(() => progressOn(page).evaluate((bar) => bar.value)).toBeGreaterThan(0.15);
  await expect(page.getByText(/小狐狸正要关门/)).toBeVisible();
  await expect(page.getByText(/旁白暂不可用/)).toBeVisible();
});
