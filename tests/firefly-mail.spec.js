import { expect, test } from "@playwright/test";

const gameUrl = "/#/data/firefly-mail";

test("离线夜景加载灯笼和草丛插画，萤火虫会飞行和渐亮", async ({ page, context }) => {
  await context.setOffline(true);
  await page.setViewportSize({ width: 360, height: 740 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(new URL("../dist/index.html#/data/firefly-mail", import.meta.url).href);

  const intro = page.locator(".firefly-intro");
  const light = intro.locator(".firefly-meadow span").first();
  const backdrop = await intro.evaluate(async (element) => {
    const source = getComputedStyle(element).backgroundImage.match(/url\("([^"]+)"\)/)?.[1];
    const image = new Image();
    image.src = source;
    await image.decode();
    return [new URL(image.src).pathname.split("/").at(-1), image.naturalWidth];
  });
  expect(backdrop).toEqual(["firefly-trail.webp", 1536]);
  await expect(page.locator(".game-page")).toHaveCSS("background-image", /firefly-trail\.webp/);
  await expect(light).toHaveCSS("animation-name", "firefly-meadow-flight");
  await expect.poll(() => light.evaluate((element) => getComputedStyle(element, "::before").animationName))
    .toBe("firefly-meadow-glimmer");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);

  await page.getByRole("button", { name: /草丛小径/ }).click();
  const banner = page.locator(".firefly-trail-picture");
  const bannerLight = banner.locator(".firefly-meadow span").first();
  await expect(banner).toHaveCSS("background-image", /firefly-trail\.webp/);
  await expect(bannerLight).toHaveCSS("animation-name", "firefly-meadow-flight");
  const illustrations = page.locator(".firefly-illustration");
  await expect(illustrations).toHaveCount(2);
  const props = await illustrations.evaluateAll(async (images) => Promise.all(images.map(async (image) => {
    await image.decode();
    return new URL(image.src).pathname.split("/").at(-1);
  })));
  expect(props).toEqual(["firefly-lantern.webp", "firefly-grass.webp"]);

  const lanternLight = page.locator(".firefly-lantern-light");
  await expect(lanternLight).toHaveCSS("transition-duration", "0.3s");
  await expect(lanternLight).toHaveCSS("opacity", "0.2");
  await actionButton(page, true).click();
  await expect(lanternLight).toHaveCSS("opacity", "0.4");
  await page.getByRole("button", { name: "撤回上一只" }).click();
  await expect(lanternLight).toHaveCSS("opacity", "0.2");
  await actionButton(page, true).click();
  await answerButton(page, 2).click();
  const lit = banner.locator(".is-lit > .firefly-waypoint");
  await expect.poll(() => lit.evaluate((element) => getComputedStyle(element, "::before").animationName))
    .toBe("firefly-waypoint-light");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(() => lanternLight.evaluate((element) => (
    Number.parseFloat(getComputedStyle(element).transitionDuration)
  ))).toBeLessThan(0.01);
  await expect(bannerLight).toHaveCSS("animation-name", "none");
  await expect.poll(() => bannerLight.evaluate((element) => getComputedStyle(element, "::before").animationName))
    .toBe("none");
  await expect.poll(() => lit.evaluate((element) => getComputedStyle(element, "::before").animationName)).toBe("none");
  await expect(banner).toHaveCSS("background-image", /firefly-trail\.webp/);
});

function answerButton(page, answer) {
  return page.getByRole("button", { name: String(answer), exact: true });
}

function actionButton(page, adding) {
  return page.getByRole("button", {
    name: adding ? /^请进草丛里的第/ : /^放走灯笼里的第/,
  }).first();
}

async function transfer(page, adding, count) {
  for (let index = 0; index < count; index += 1) {
    await actionButton(page, adding).click();
  }
}

async function observePlayback(page) {
  await page.addInitScript(() => {
    window.fireflyClips = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      const clip = new URL(this.src).pathname.split("/").at(-1);
      const result = play.call(this);
      result.then(() => window.fireflyClips.push(clip), () => {});
      return result;
    };
  });
}

test("萤火虫邮路从数学菜单打开，可用键盘操作、撤回、重数和听提示", async ({ page }) => {
  const audioErrors = [];
  page.on("response", (response) => {
    if (response.url().includes("/audio/firefly-") && response.status() >= 400) audioErrors.push(response.url());
  });
  await observePlayback(page);
  await page.goto("/");
  await page.getByRole("link", { name: /学数学/ }).press("Enter");
  await page.getByRole("link", { name: /萤火虫邮路/ }).press("Enter");
  await expect(page.getByRole("heading", { name: "萤火虫邮路" })).toBeFocused();
  await expect(page.getByRole("button", { name: /石桥边/ })).toBeDisabled();
  await page.getByRole("button", { name: /草丛小径/ }).press("Enter");
  await expect.poll(() => page.evaluate(() => window.fireflyClips)).toContain("firefly-add-1-1.wav");

  await actionButton(page, true).press("Enter");
  await expect(page.getByRole("heading", { name: "现在一共有几只？" })).toBeFocused();
  await expect.poll(() => page.evaluate(() => window.fireflyClips)).toContain("firefly-answer-add.wav");

  await page.getByRole("button", { name: "撤回上一只" }).press("Enter");
  await expect(actionButton(page, true)).toBeFocused();
  await expect(answerButton(page, 2)).toHaveCount(0);
  await actionButton(page, true).press("Enter");
  await answerButton(page, 1).press("Enter");
  await expect(page.locator(".firefly-retry")).toBeVisible();

  const firstLight = page.getByRole("button", { name: "数灯笼里的第 1 只萤火虫" });
  await firstLight.press("Enter");
  await expect(firstLight).toHaveAttribute("aria-pressed", "true");
  await answerButton(page, 2).press("Enter");
  await expect(page.getByText("1 + 1 = 2", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "点亮下一盏灯" })).toBeFocused();
  await page.getByRole("button", { name: "前往木桥" }).press("Enter");
  await expect(page.getByText("灯笼里有 2 只萤火虫，再请进 1 只。")).toBeVisible();
  expect(audioErrors).toEqual([]);

  await page.getByRole("button", { name: "邮路地图" }).press("Enter");
  await expect(page.getByRole("button", { name: /石桥边/ })).toBeDisabled();
  await page.getByRole("link", { name: "返回游戏菜单" }).press("Enter");
  await expect(page.locator("#game-firefly-mail")).toBeFocused();
});

test("窄屏可以逐级送完五条邮路，解锁进度在刷新后保留", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 720 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await observePlayback(page);
  await page.goto(gameUrl);
  const sound = page.getByRole("button", { name: "声音", exact: true });
  await sound.click();
  await page.getByRole("button", { name: /草丛小径/ }).click();

  const stages = [
    { next: "石桥边", tasks: [[true, 1, 2], [true, 1, 3], [true, 3, 5]] },
    { next: "树洞邮站", tasks: [[false, 1, 2], [false, 2, 3], [false, 3, 1]] },
    { next: "月光河湾", tasks: [[true, 2, 4], [false, 1, 3], null] },
    { next: "山顶邮局", tasks: [[true, 2, 7], [false, 2, 8], [true, 6, 10]] },
    { next: null, tasks: [[false, 4, 3], [true, 0, 6], [false, 6, 0]] },
  ];

  for (const [route, { next, tasks }] of stages.entries()) {
    for (const [stop, task] of tasks.entries()) {
      const addingByStory = await actionButton(page, true).count() > 0;
      const [adding, change, answer] = task ?? [addingByStory, 2 + Number(!addingByStory), addingByStory ? 5 : 2];
      if (route === 3 && stop === 0) {
        await expect(page.locator(".firefly-slot")).toHaveCount(10);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
      }
      if (route === 4 && stop === 0) {
        await page.getByRole("button", { name: "直接答题" }).click();
        await expect(page.getByText("7 − 4 = ？", { exact: true })).toBeVisible();
        await answerButton(page, 2).click();
        await expect(page.locator(".firefly-retry")).toBeVisible();
        await page.getByRole("button", { name: "用灯笼数一数" }).click();
      }
      if (route === 3 && stop === 1) {
        await expect(page.getByRole("button", { name: /^放走灯笼里的第/ })).toHaveCount(10);
      }
      if (route === 3 && stop === 2) {
        const firstBug = actionButton(page, true);
        const sixthBug = page.getByRole("button", { name: "请进草丛里的第 6 只萤火虫" });
        const firstRowTop = () => firstBug.evaluate((button) => (
          button.getBoundingClientRect().top - button.closest(".firefly-grass-scene").getBoundingClientRect().top
        ));
        const initialTop = await firstRowTop();
        await sixthBug.click();
        await expect(sixthBug).toHaveCount(0);
        expect(await firstRowTop()).toBeCloseTo(initialTop, 1);
        await page.getByRole("button", { name: "撤回上一只" }).click();
        await expect(sixthBug).toBeVisible();
        expect(await firstRowTop()).toBeCloseTo(initialTop, 1);
      }
      if (route === 4 && stop === 1) {
        await page.getByRole("button", { name: "重听", exact: true }).click();
        await expect.poll(() => page.evaluate(() => window.fireflyClips)).toContain("firefly-add-6-0.wav");
        await sound.click();
      }
      await transfer(page, adding, change);
      if (route === 1 && stop === 0) {
        await expect(page.getByRole("button", { name: /^已回到草丛里的第/ })).toHaveCount(1);
      }
      await answerButton(page, answer).click();
      if (answer === 0) await expect(page.getByText("月亮照亮小路，小狐狸继续送信。")).toBeVisible();
      await page.locator("#firefly-continue").click();
    }
    await expect(page.getByRole("heading", { name: /收到信啦/ })).toBeVisible();
    await expect(page.locator(".firefly-postcard .is-lit")).toHaveCount(3);
    if (next) await page.getByRole("button", { name: `去${next}` }).click();
  }

  await page.reload();
  for (const name of ["草丛小径", "石桥边", "树洞邮站", "月光河湾", "山顶邮局"]) {
    const route = page.getByRole("button", { name: new RegExp(name) });
    await expect(route).toBeEnabled();
    await expect(route).toContainText("已送达");
  }
});

test("280 像素到分栏边界均保留 44 像素触控区", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, reducedMotion: "reduce" });
  try {
    const page = await context.newPage();
    await page.goto(gameUrl);
    for (const width of [280, 701, 720, 721]) {
      await page.setViewportSize({ width, height: 650 });
      await page.getByRole("button", { name: /草丛小径/ }).tap();
      const grassBug = actionButton(page, true);
      for (const bug of [grassBug, page.locator(".firefly-lantern .firefly-bug").first()]) {
        const size = await bug.boundingBox();
        expect(size.width, `触控宽度（视口 ${width}px）`).toBeGreaterThanOrEqual(44);
        expect(size.height, `触控高度（视口 ${width}px）`).toBeGreaterThanOrEqual(44);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await grassBug.tap();
      await expect(answerButton(page, 2)).toBeVisible();
      await page.getByRole("button", { name: "撤回上一只" }).tap();
      await expect(grassBug).toBeEnabled();
      await page.getByRole("button", { name: "邮路地图" }).tap();
    }
  } finally {
    await context.close();
  }
});

test("滚动页面后移入和撤回的飞行位置仍然正确", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 340 });
  await page.addInitScript(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (keyframes, options) {
      if (this.matches(".firefly-glow") && keyframes[0].transform?.startsWith("translate(")) {
        const [x, y] = keyframes[0].transform.match(/-?[\d.]+(?=px)/g).map(Number);
        const rect = this.getBoundingClientRect();
        window.flightOrigin = { x: rect.left + scrollX + x, y: rect.top + scrollY + y };
      }
      return animate.call(this, keyframes, options);
    };
  });
  await page.goto(gameUrl);
  await page.getByRole("button", { name: /草丛小径/ }).click();
  const bug = actionButton(page, true);
  await bug.scrollIntoViewIfNeeded();
  async function lightPosition(button) {
    return button.locator(".firefly-glow").evaluate((light) => {
      const rect = light.getBoundingClientRect();
      return { x: rect.left + scrollX, y: rect.top + scrollY, scrollY };
    });
  }

  async function expectFlightFrom(start) {
    const origin = await page.evaluate(() => window.flightOrigin);
    expect(origin.x).toBeCloseTo(start.x, 0);
    expect(origin.y).toBeCloseTo(start.y, 0);
  }

  const start = await lightPosition(bug);
  expect(start.scrollY).toBeGreaterThan(0);
  await bug.click();
  await expectFlightFrom(start);

  const inside = page.getByRole("button", { name: "数灯笼里的第 2 只萤火虫" });
  const undo = page.getByRole("button", { name: "撤回上一只" });
  await expect.poll(() => inside.locator(".firefly-glow").evaluate((light) => light.getAnimations().length)).toBe(0);
  await undo.scrollIntoViewIfNeeded();
  const undoStart = await lightPosition(inside);
  await undo.click();
  await expectFlightFrom(undoStart);
});
