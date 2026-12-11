import { devices, expect, test } from "@playwright/test";

const { defaultBrowserType, ...iPad } = devices["iPad Mini"];
test.use({ ...iPad, reducedMotion: "reduce" });

async function expectSingleScreen(page) {
  const game = page.locator(".game");
  await expect(game).toBeVisible();
  await expect.poll(() => game.evaluate((element) => {
    const viewport = window.visualViewport;
    const root = document.documentElement;
    return {
      pageFits: root.scrollHeight <= root.clientHeight && root.scrollWidth <= root.clientWidth,
      gameFits: element.getBoundingClientRect().bottom <= viewport.height,
    };
  })).toEqual({ pageFits: true, gameFits: true });
}

const routes = [
  "english/post-office", "english/animal-gifts", "english/letter-match",
  "english/vocabulary-book", "english/word-memory", "english/word-builder",
  "data/post-office", "data/mail-sorting", "data/parcel-train", "data/air-mail",
  "data/firefly-mail", "data/number-match", "data/orchard-counting",
  "explore/forest-puzzle", "explore/colour-it", "explore/meteor-postcard",
];

for (const [orientation, viewport] of [
  ["landscape", { width: 1024, height: 620 }],
  ["portrait", { width: 768, height: 900 }],
]) {
  test(`games fit an iPad ${orientation} viewport`, async ({ page }) => {
    await page.setViewportSize(viewport);
    for (const route of routes) {
      await test.step(route, async () => {
        await page.goto(`/#/${route}`);
        await expectSingleScreen(page);
      });
    }
  });
}

test("the 16-piece puzzle and its replay button fit iPad landscape", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 620 });

  await page.goto("/#/explore/forest-puzzle");
  await page.getByRole("button", { name: "16 块", exact: true }).tap();
  const puzzleTargets = await page.locator(".puzzle-slot, .puzzle-tray .puzzle-piece").evaluateAll((buttons) =>
    buttons.map((button) => Math.min(button.getBoundingClientRect().width, button.getBoundingClientRect().height)),
  );
  expect(Math.min(...puzzleTargets)).toBeGreaterThanOrEqual(44);
  await expectSingleScreen(page);
  for (let index = 0; index < 16; index += 1) {
    await page.locator(`[data-piece="${index}"]`).tap();
    await page.getByRole("button", { name: `第 ${index + 1} 格`, exact: true }).tap();
  }
  await expect(page.getByRole("button", { name: "再拼一次" })).toBeVisible();
  await expectSingleScreen(page);
});

test("challenge vocabulary games keep their next action on screen in iPad landscape", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 620 });
  const tap = async (button) => {
    await expect(button).toBeInViewport({ ratio: 1 });
    await button.tap();
  };
  await page.goto("/#/english/word-builder");
  await tap(page.getByRole("button", { name: "挑战", exact: true }));
  const tiles = page.getByRole("group", { name: "可选字母" });
  for (const character of "turtle") {
    await tap(tiles.getByRole("button", { name: character, exact: true }).and(page.locator(":enabled")).first());
  }
  await expectSingleScreen(page);
  await tap(page.getByRole("button", { name: "下一个词" }));
  await expect(page.getByText("第 2 / 5 个词")).toBeVisible();

  await page.goto("/#/english/word-memory");
  await tap(page.getByRole("button", { name: "挑战", exact: true }));
  await tap(page.locator("#memory-turtle-word"));
  await tap(page.locator("#memory-squirrel-picture"));
  await expect(page.getByText("这两张不成对，记住位置再试。")).toBeVisible();
  await expectSingleScreen(page);
  await tap(page.getByRole("button", { name: "盖回去，再试" }));
  await expect(page.locator('[data-mismatch="true"]')).toHaveCount(0);
});

test("larger boards and gameplay feedback stay in the iPad landscape viewport", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 620 });
  const tap = (name) => page.getByRole("button", { name, exact: true }).tap();

  await page.goto("/#/explore/colour-it");
  await tap("字母");
  await expectSingleScreen(page);
  await page.goto("/#/data/orchard-counting");
  await tap("7–10");
  const fruit = page.locator(".orchard-picking").getByRole("button");
  const total = await fruit.count();
  for (let index = 0; index < total; index += 1) await fruit.nth(index).tap();
  await tap(String(total));
  await expect(page.getByRole("button", { name: "摘下一篮" })).toBeVisible();
  await expectSingleScreen(page);

  await page.goto("/#/data/number-match");
  for (const value of [1, 2, 3]) {
    await tap(`数字 ${value}`);
    await tap(`${value} 个圆点`);
  }
  await expect(page.getByRole("button", { name: "再玩一遍" })).toBeVisible();
  await expectSingleScreen(page);

  await page.goto("/#/data/post-office");
  await tap("7–10");
  await tap("贴第 2 张邮票");
  await tap("开始送信");
  await expectSingleScreen(page);

  await page.goto("/#/data/mail-sorting");
  await tap("7–10");
  await tap("2 号邮袋");
  await page.locator("#practice").tap();
  await tap("7 号邮袋");
  await expect(page.locator("#next")).toBeVisible();
  await expectSingleScreen(page);

  await page.route("**/cargo-renderer-v2.js", (route) => route.abort());
  await page.goto("/#/data/parcel-train");
  await tap("绿车厢装一件");
  await tap("开始送包裹");
  await tap("发车");
  await expectSingleScreen(page);

  await page.goto("/#/data/firefly-mail");
  await tap(/草丛小径/);
  await page.getByRole("button", { name: /^请进草丛里的第 1 只/ }).tap();
  await tap("3");
  await expect(page.locator(".firefly-answer").getByText("我们再数数。")).toBeVisible();
  await expectSingleScreen(page);
});

test("the zero-change firefly round fits after a retry on iPad", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 620 });
  await page.addInitScript(() => localStorage.setItem("forest-post-office.firefly-mail.completed", "4"));
  await page.goto("/#/data/firefly-mail");
  await page.getByRole("button", { name: /山顶邮局/ }).tap();
  for (let index = 0; index < 4; index += 1) {
    await page.getByRole("button", { name: /^放走灯笼里的第/ }).first().tap();
  }
  await page.getByRole("button", { name: "3", exact: true }).tap();
  await page.locator("#firefly-continue").tap();
  await page.getByRole("button", { name: "5", exact: true }).tap();
  await expect(page.locator(".firefly-answer").getByText("我们再数数。")).toBeVisible();
  await expectSingleScreen(page);
});

test("tracing templates keep 44-pixel touch targets on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 280, height: 568 });
  await page.goto("/#/explore/colour-it");
  await page.getByRole("button", { name: "字母", exact: true }).tap();
  const templates = page.getByRole("group", { name: "字母图样" }).getByRole("button");
  await expect(templates).toHaveCount(10);
  const targetSizes = await templates.evaluateAll((buttons) => buttons.map((button) => {
    const { width, height } = button.getBoundingClientRect();
    return Math.min(width, height);
  }));
  expect(Math.min(...targetSizes)).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(280);
});

test("touch strokes are confined to the tracing paper while the surrounding page can scroll", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "A continuous native touch gesture uses Chromium's input protocol.");
  await page.setViewportSize({ width: 1024, height: 620 });
  await page.goto("/#/explore/colour-it");
  await page.getByRole("button", { name: "正方形" }).tap();
  await page.evaluate(() => {
    document.body.style.paddingBottom = "400px";
    document.body.dataset.touchMoves = "0";
    document.body.addEventListener("touchmove", () => {
      document.body.dataset.touchMoves = String(Number(document.body.dataset.touchMoves) + 1);
    });
  });

  const input = await context.newCDPSession(page);
  const sendTouch = (type, point) => input.send("Input.dispatchTouchEvent", {
    type,
    touchPoints: point ? [point] : [],
  });
  const paper = page.locator(".trace-paper");
  const canvas = page.getByRole("img", { name: "描画正方形" });
  const box = await canvas.boundingBox();
  const point = (x, y) => ({ x: box.x + x / 240 * box.width, y: box.y + y / 200 * box.height });

  const drawing = () => canvas.evaluate((element) => element.toDataURL());
  const blank = await drawing();
  await sendTouch("touchStart", point(63, 59));
  await sendTouch("touchMove", point(121, 60));
  await expect.poll(drawing).not.toBe(blank);
  const partial = await drawing();
  await sendTouch("touchMove", point(250, 60));
  await sendTouch("touchMove", point(177, 157));
  expect(await drawing()).toBe(partial);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  for (const [x, y] of [[121, 60], [177, 43], [177, 117], [250, 117]]) {
    await sendTouch("touchMove", point(x, y));
  }
  await sendTouch("touchEnd");
  await sendTouch("touchStart", point(177, 119));
  for (const [x, y] of [[177, 173], [63, 173], [63, 59]]) {
    await sendTouch("touchMove", point(x, y));
  }
  await sendTouch("touchEnd");
  await expect(page.getByText("正方形描好啦！")).toBeVisible();

  const paperBox = await paper.boundingBox();
  const edge = { x: paperBox.x + 3, y: paperBox.y + paperBox.height - 25 };
  await sendTouch("touchStart", edge);
  await sendTouch("touchMove", { ...edge, y: edge.y - 160 });
  await sendTouch("touchEnd");
  await expect(page.locator("body")).toHaveAttribute("data-touch-moves", "0");
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  await sendTouch("touchStart", { x: 20, y: 450 });
  await sendTouch("touchMove", { x: 20, y: 380 });
  await sendTouch("touchMove", { x: 20, y: 200 });
  await sendTouch("touchEnd");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});
