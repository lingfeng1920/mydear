import { expect, test } from "@playwright/test";

const offlinePage = new URL("../dist/index.html", import.meta.url).href;

async function enter(page, context, game, range) {
  await context.setOffline(true);
  await page.setViewportSize({ width: 280, height: 740 });
  await page.addInitScript(() => {
    window.playingClips = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      const clip = new URL(this.src).pathname.split("/").at(-1);
      const playback = play.call(this);
      playback.then(() => window.playingClips.push(clip), () => {});
      return playback;
    };
  });
  await page.goto(`${offlinePage}#/data/${game}`);
  const picker = page.getByRole("group", { name: "数字范围" });
  const rangeButton = picker.getByRole("button", { name: range, exact: true });
  await rangeButton.press("Enter");
  await expect(rangeButton).toHaveAttribute("aria-pressed", "true");
  await page.locator(game === "post-office" ? "#stamp-1" : "#bag-2").press("Enter");
  await page.locator("#practice").press("Enter");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(280);
}

async function expectClip(page, file) {
  await expect.poll(() => page.evaluate(() => window.playingClips)).toContain(file);
}

async function next(page) {
  const button = page.locator("#next");
  await expect(button).toBeFocused();
  await button.press("Enter");
}

async function sceneArt(locator) {
  return locator.evaluate(async (element) => {
    const source = getComputedStyle(element).backgroundImage.match(/url\("([^"]+)"\)/)?.[1];
    const image = new Image();
    image.src = source;
    await image.decode();
    return new URL(image.src).pathname.split("/").at(-1);
  });
}

for (const { range, targets, keep } of [
  { range: "4–6", targets: [4, 5, 6], keep: 4 },
  { range: "7–10", targets: [7, 8, 9, 10], keep: 8 },
]) {
  test(`贴邮票 ${range} 支持逐张贴取、数量动画和离线通关`, async ({ page, context }) => {
    await enter(page, context, "post-office", range);
    expect(await sceneArt(page.locator(".envelope"))).toBe("stamp-envelope.webp");
    expect(await sceneArt(page.locator(".stamp-tray"))).toBe("stamp-tray.webp");
    await page.locator("#check-stamps").press("Enter");
    await expect(page.locator("#game-hint")).toContainText("还少了");
    for (const target of targets) {
      await expect(page.getByRole("heading", { name: `请贴 ${target} 张邮票` })).toBeVisible();
      if (target === 10) await expectClip(page, "math-task-10.wav");
      for (let index = 0; index < target; index += 1) {
        await page.locator(`#stamp-${index}`).press("Enter");
      }
      await expect(page.locator(".count-target .filled")).toHaveCount(target);
      await expect(page.locator(".stamp-counter")).toContainText(`已贴 ${target} / 目标 ${target}`);
      const stamp = page.locator(`#slot-${target - 1} .postmark`);
      await expect(stamp).toHaveCSS("animation-name", "stamp-lands");
      await page.emulateMedia({ reducedMotion: "reduce" });
      await expect(stamp).toHaveCSS("animation-name", "none");
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.locator("#check-stamps").press("Enter");
      await next(page);
    }

    const capacity = targets.at(-1);
    await expect(page.getByRole("heading", { name: "取回多余的邮票" })).toBeFocused();
    await expectClip(page, `math-adjust-${keep}.wav`);
    await page.locator("#check-stamps").press("Enter");
    await expect(page.locator("#game-hint")).toContainText("贴多了");
    await page.locator("#slot-0").press("Enter");
    await expect(page.locator("#stamp-0")).toBeFocused();
    await page.locator("#stamp-0").press("Enter");
    await expect(page.getByRole("group", { name: `信封，已贴 ${capacity} 张邮票` })).toBeVisible();
    for (let index = 0; index < capacity - keep; index += 1) {
      await page.locator(`#slot-${index}`).press("Enter");
      await expect(page.getByRole("group", { name: `信封，已贴 ${capacity - index - 1} 张邮票` })).toBeVisible();
    }
    await page.locator("#check-stamps").press("Enter");
    await next(page);
    await expect(page.getByRole("heading", { name: "信都寄出去啦！" })).toBeFocused();
    await page.getByRole("button", { name: "换个数字范围" }).press("Enter");
    await expect(page.getByRole("button", { name: range, exact: true })).toHaveAttribute("aria-pressed", "true");
  });

  test(`按数字分信 ${range} 支持乱序点数、配对和两种比较`, async ({ page, context }) => {
    await enter(page, context, "mail-sorting", range);
    expect(await sceneArt(page.locator(".sorting-bag").first())).toBe("sorting-sack.webp");
    const sound = page.getByRole("button", { name: "声音", exact: true });
    await sound.press("Enter");
    for (const target of targets) {
      const letters = page.getByRole("group", { name: `${target} 封信`, exact: true });
      await expect(letters.locator(".sorting-letter")).toHaveCount(target);
      const last = letters.locator(`#count-letter-${target}`);
      await last.press("Enter");
      await expect(last.locator(".letter-count")).toHaveText("1");
      await expect(last.locator(".letter-count")).toHaveCSS("animation-name", "sorting-count-pop");
      await last.press("Enter");
      await expect(letters.locator(".counted")).toHaveCount(1);

      for (let index = 1; index < target; index += 1) {
        if (target === 10 && index === 8) await sound.press("Enter");
        await letters.locator(`#count-letter-${index}`).press("Enter");
      }
      await expect(letters.locator(`#count-letter-${target - 1} .letter-count`)).toHaveText(String(target));
      await page.locator(`#bag-${target}`).press("Enter");
      await expect(last).toHaveCSS("animation-name", "sort-into-bag");
      if (target === 10) {
        await page.setViewportSize({ width: 740, height: 420 });
        await expect.poll(() => last.evaluate((button) => {
          const flight = button.getAnimations().find((animation) => animation.animationName === "sort-into-bag");
          flight.finish();
          const icon = button.querySelector(".icon").getBoundingClientRect();
          const opening = document.querySelector(".choice-confirmed .sorting-bag-opening").getBoundingClientRect();
          return Math.hypot(icon.left + icon.width / 2 - opening.left, icon.top + icon.height / 2 - opening.top);
        })).toBeLessThan(2);
        await page.setViewportSize({ width: 280, height: 740 });
        await expectClip(page, "ten.wav");
        await expect.poll(() => page.evaluate(() => {
          const ten = window.playingClips.lastIndexOf("ten.wav");
          return ten >= 0 && window.playingClips.slice(ten + 1).includes("success.wav");
        })).toBe(true);
      }
      await page.emulateMedia({ reducedMotion: "reduce" });
      await expect(last).toHaveCSS("animation-name", "none");
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await next(page);
    }
    const most = targets.at(-1);
    await expect(page.getByRole("heading", { name: "哪袋里的信更多？" })).toBeFocused();
    await page.locator(`#bag-${most}`).press("Enter");
    await next(page);
    await expect(page.getByRole("heading", { name: "哪袋里的信更少？" })).toBeFocused();
    await page.locator(`#bag-${most}`).press("Enter");
    await expect(page.locator("#game-hint")).toContainText("比一比");
    await page.locator(`#bag-${most - 1}`).press("Enter");
    await next(page);
    await expect(page.getByRole("heading", { name: "信都分好啦！" })).toBeFocused();
    await page.getByRole("button", { name: "再玩一遍" }).press("Enter");
    await expect(page.getByRole("group", { name: `${targets[0]} 封信`, exact: true })).toBeVisible();
    await expect(page.locator(".sorting-letter.counted")).toHaveCount(0);
  });
}
