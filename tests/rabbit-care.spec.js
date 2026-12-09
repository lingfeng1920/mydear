import { expect, test } from "@playwright/test";

test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 650 }, reducedMotion: "reduce" });

const route = "/#/explore/rabbit-care";
const carrotButton = (page) => page.getByRole("button", { name: "胡萝卜", exact: true });
const bowlButton = (page) => page.getByRole("button", { name: "食盆", exact: true });
const repeatButton = (page) => page.getByRole("button", { name: "再喂一次" });

test("rabbit care works offline from the workshop, with keyboard, mute and replay", async ({ page, context }) => {
  await context.setOffline(true);
  await page.addInitScript(() => {
    const NativeAudio = window.Audio;
    window.rabbitAudio = { played: [], paused: 0 };
    window.Audio = class extends NativeAudio {
      play() {
        window.rabbitAudio.played.push(new URL(this.src).pathname.split("/").at(-1));
        return super.play();
      }
      pause() {
        window.rabbitAudio.paused += 1;
        return super.pause();
      }
    };
  });
  const audio = () => page.evaluate(() => window.rabbitAudio);
  await page.goto(new URL("../dist/index.html", import.meta.url).href);
  await page.getByRole("link", { name: /森林工坊/ }).click();
  const gameLink = page.getByRole("link", { name: /照料新来的小兔/ });
  const intro = page.waitForResponse((response) => response.ok() && response.url().includes("/rabbit-care-intro.wav"));
  await gameLink.click();
  await intro;
  await expect.poll(() => page.getByRole("img", { name: "小兔" }).evaluate((img) => img.naturalWidth)).toBe(256);

  await page.getByRole("button", { name: "声音", exact: true }).click();
  const carrot = carrotButton(page);
  const bowl = bowlButton(page);
  await carrot.press("Enter");
  await expect(bowl).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText("小兔吃到胡萝卜啦！")).toBeVisible();
  await expect(page.locator(".rabbit-heart")).toBeVisible();
  await expect(repeatButton(page)).toBeFocused();
  expect((await audio()).played).toEqual(["rabbit-care-intro.wav"]);

  const fed = page.waitForResponse((response) => response.ok() && response.url().includes("/rabbit-care-fed.wav"));
  await page.getByRole("button", { name: "重听" }).click();
  await fed;
  await repeatButton(page).press("Enter");
  await expect(carrot).toBeFocused();
  await expect(carrot).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".rabbit-heart")).toHaveCount(0);
  const paused = (await audio()).paused;
  await page.getByRole("link", { name: "返回游戏菜单" }).click();
  await expect(gameLink).toBeFocused();
  expect((await audio()).paused).toBeGreaterThan(paused);
});

test("the dish and carrot fit narrow touch screens and the replay fits tablet landscape", async ({ page }) => {
  await page.setViewportSize({ width: 280, height: 568 });
  await page.goto(route);
  const carrot = carrotButton(page);
  const bowl = bowlButton(page);
  for (const control of [carrot, bowl]) {
    await expect(control).toBeInViewport({ ratio: 1 });
    const { width, height } = await control.boundingBox();
    expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(280);
  await bowl.tap();
  await expect(page.getByText("先点一下胡萝卜。")).toBeVisible();
  await carrot.tap();
  await expect(carrot).toHaveAttribute("aria-pressed", "true");
  await bowl.tap();
  await expect(repeatButton(page)).toBeVisible();

  await page.setViewportSize({ width: 1024, height: 620 });
  await expect(repeatButton(page)).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(620);
  await repeatButton(page).tap();
  await expect(carrot).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("finishing with the keyboard clears an active drag", async ({ page }) => {
  await page.goto(route);
  const carrot = carrotButton(page);
  await carrot.tap();
  const source = await carrot.boundingBox();
  await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2);
  await page.mouse.down();
  await page.mouse.move(source.x, source.y + source.height + 32, { steps: 5 });
  await expect(page.locator(".rabbit-carrot-drag")).toBeVisible();

  await bowlButton(page).press("Enter");
  await expect(page.locator(".rabbit-carrot-drag")).toHaveCount(0);
  await page.mouse.up();
  await expect(repeatButton(page)).toBeFocused();
  await expect(page.getByText("小兔吃到胡萝卜啦！")).toBeVisible();
});

test("dragging tolerates a near drop and recovers after misses or canceled touches", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "Continuous native touch uses Chromium's input protocol.");
  await page.goto(route);
  const carrot = carrotButton(page);
  const bowl = bowlButton(page);
  const source = await carrot.boundingBox();
  const target = await bowl.boundingBox();
  const from = { x: source.x + source.width / 2, y: source.y + source.height / 2 };
  const near = { x: target.x - 7, y: target.y + target.height / 2 };
  const outside = { x: from.x, y: from.y + 75 };
  await page.evaluate(() => { document.body.style.paddingBottom = "400px"; });
  const input = await context.newCDPSession(page);
  const touch = (type, point) => input.send("Input.dispatchTouchEvent", { type, touchPoints: point ? [point] : [] });

  await touch("touchStart", from);
  await touch("touchMove", near);
  await expect(page.locator(".rabbit-carrot-drag")).toBeVisible();
  await touch("touchCancel");
  await expect(page.locator(".rabbit-carrot-drag")).toHaveCount(0);
  await expect(carrot).toHaveAttribute("aria-pressed", "false");

  await touch("touchStart", from);
  await touch("touchMove", outside);
  await touch("touchEnd");
  await expect(page.getByText("差一点！拖近食盆，或者点一下食盆。")).toBeVisible();
  await expect(carrot).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  await touch("touchStart", from);
  await touch("touchMove", near);
  await touch("touchEnd");
  await expect(repeatButton(page)).toBeVisible();
  await expect(page.locator(".rabbit-carrot-drag")).toHaveCount(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});
