import { expect, test } from "@playwright/test";

test("forest puzzle increases piece counts, changes pictures, and supports tap, drag and keyboard", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /森林工坊/ }).click();
  await page.getByRole("link", { name: /森林拼图/ }).click();

  const board = page.getByRole("group", { name: "拼图板" });
  const tray = page.getByRole("group", { name: "待拼拼片" });
  for (const total of [4, 6, 9, 12, 16, 4]) {
    await page.getByRole("button", { name: `${total} 块`, exact: true }).click();
    await expect(board.getByRole("button")).toHaveCount(total);
    await expect(tray.getByRole("button")).toHaveCount(total);
  }
  await page.getByRole("button", { name: "河边邮站" }).click();
  await expect(page.getByRole("img", { name: "河边邮站拼图原图" })).toBeVisible();

  const piece = (index) => tray.locator(`[data-piece="${index}"]`);
  await piece(0).press("Enter");
  await expect(board.getByRole("button", { name: "第 1 格", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByText("试试另一个格子。")).toBeVisible();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Enter");
  await expect(tray.locator("button:not(:disabled)").first()).toBeFocused();

  const source = await piece(1).boundingBox();
  const occupied = await board.getByRole("button", { name: "第 1 格，已放好", exact: true }).boundingBox();
  const target = await board.getByRole("button", { name: "第 2 格", exact: true }).boundingBox();
  await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2);
  await page.mouse.down();
  await page.mouse.move(occupied.x + occupied.width / 2, occupied.y + occupied.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByText("这一格已经拼好啦，试试旁边的空格。")).toBeVisible();
  await expect(piece(1)).toHaveAttribute("aria-pressed", "true");

  await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2);
  await page.mouse.down();
  await page.mouse.move(target.x - 3, target.y + target.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByText("已拼 2 / 4 块")).toBeVisible();

  for (const index of [2, 3]) {
    await piece(index).click();
    await board.getByRole("button", { name: `第 ${index + 1} 格`, exact: true }).click();
  }
  await expect(page.getByText("拼好啦！森林的图画完整了。")).toBeVisible();
  await page.getByRole("button", { name: "挑战更多拼片" }).press("Enter");
  await expect(page.getByText("已拼 0 / 6 块")).toBeVisible();
  await expect(tray.getByRole("button").first()).toBeFocused();
  await page.getByRole("link", { name: "返回游戏菜单" }).click();
  await expect(page.getByRole("link", { name: /森林拼图/ })).toBeFocused();
});

test("a touch drag snaps a puzzle piece onto the board on a narrow screen", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 360, height: 1024 }, hasTouch: true, isMobile: true });
  try {
    const page = await context.newPage();
    await page.goto("/#/explore/forest-puzzle");
    const source = await page.locator('[data-piece="0"]').boundingBox();
    const target = await page.getByRole("button", { name: "第 1 格", exact: true }).boundingBox();
    const client = await context.newCDPSession(page);
    const from = { x: Math.round(source.x + source.width / 2), y: Math.round(source.y + source.height / 2) };
    const to = { x: Math.round(target.x - 3), y: Math.round(target.y + target.height / 2) };

    await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [from] });
    await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [to] });
    await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect(page.getByText("已拼 1 / 4 块")).toBeVisible();

    await page.setViewportSize({ width: 280, height: 900 });
    await page.getByRole("button", { name: "16 块", exact: true }).tap();
    await expect(page.getByRole("group", { name: "拼图板" }).getByRole("button")).toHaveCount(16);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(280);
    const controls = await page.locator(".puzzle-slot, .puzzle-tray .puzzle-piece").evaluateAll((buttons) =>
      buttons.map((button) => Math.min(button.getBoundingClientRect().width, button.getBoundingClientRect().height)),
    );
    expect(Math.min(...controls)).toBeGreaterThanOrEqual(44);
  } finally {
    await context.close();
  }
});

test("letter delivery alternates cases and lets the player correct a wrong delivery", async ({ page }) => {
  await page.goto("/#/english");
  await page.getByRole("link", { name: /字母找朋友/ }).click();
  await page.getByRole("button", { name: "U–Z", exact: true }).click();
  const envelope = page.getByRole("heading", { name: /找它的.*朋友/ });
  const delivered = new Set();
  for (let index = 0; index < 6; index += 1) {
    const uppercase = index % 2 === 0;
    const friendCase = uppercase ? "小写" : "大写";
    await expect(envelope).toContainText(`找它的${friendCase}朋友`);
    const glyph = await envelope.locator("[lang=en]").innerText();
    expect(glyph).toMatch(uppercase ? /^[U-Z]$/ : /^[u-z]$/);
    delivered.add(glyph.toUpperCase());
    const choices = page.getByRole("group", { name: `${friendCase}字母邮筒` }).getByRole("button");
    const friend = uppercase ? glyph.toLowerCase() : glyph.toUpperCase();
    const correct = page.getByRole("button", { name: `${friendCase} ${friend}`, exact: true });
    await expect(choices).toHaveCount(3);
    expect(new Set(await choices.allTextContents()).size).toBe(3);
    if (index === 0) {
      await choices.filter({ hasNotText: new RegExp(`^${friend}$`) }).first().press("Enter");
      await expect(page.getByRole("status").filter({ hasText: "这封信还没送对" })).toBeVisible();
      await expect(page.getByText("已送 0 / 6 封")).toBeVisible();
    }
    await correct.press("Enter");
    await expect(correct).toHaveAttribute("data-state", "matched");
    await expect(page.getByText(`已送 ${index + 1} / 6 封`)).toBeVisible();
    if (index < 5) {
      const next = page.getByRole("button", { name: "送下一封" });
      await expect(next).toBeFocused();
      await next.press("Enter");
      await expect(envelope).toBeFocused();
    }
  }
  expect([...delivered].sort().join("")).toBe("UVWXYZ");
  await expect(page.getByText(/字母信都送到了/)).toBeVisible();
  await page.getByRole("button", { name: "试试翻牌" }).press("Enter");
  const memoryBoard = page.getByRole("group", { name: "翻牌区" });
  await expect(memoryBoard).toBeFocused();
  await expect(memoryBoard.getByRole("button", { name: /^翻开第/ })).toHaveCount(12);
  await expect(page.getByText("已配 0 / 6 对")).toBeVisible();
});

test("letter memory hides card faces, keeps pairs, and clears pending reveals when switching", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0; });
  await page.clock.install();
  await page.goto("/#/english/letter-match");
  await page.getByRole("button", { name: "翻牌挑战" }).click();
  const board = page.getByRole("group", { name: "翻牌区" });
  const card = (index) => board.getByRole("button").nth(index);
  await expect(board.getByRole("button", { name: /^翻开第/ })).toHaveCount(10);
  await expect(board.locator("[lang=en]")).toHaveCount(0);

  await card(0).press("Enter");
  await expect(card(0)).toHaveAccessibleName("第 1 张，小写 a");
  await card(0).press("Enter");
  await card(1).press("Enter");
  await expect(page.getByText("这两张还不是一对。")).toBeVisible();
  await expect(card(2)).toBeDisabled();
  await card(2).press("Enter");
  await expect(card(2)).toHaveAccessibleName("翻开第 3 张卡");
  await page.clock.runFor(1600);
  await expect(board.locator("[lang=en]")).toHaveCount(0);

  for (const [pair, [first, second]] of [[0, 9], [1, 2], [3, 4], [5, 6], [7, 8]].entries()) {
    await card(first).click();
    await card(second).click();
    await expect(card(first)).toHaveAccessibleName(/已配对/);
    await expect(card(second)).toHaveAccessibleName(/已配对/);
    await expect(card(first)).toHaveAttribute("tabindex", "-1");
    await expect(card(second)).toHaveAttribute("tabindex", "-1");
    await expect(page.getByText(`已配 ${pair + 1} / 5 对`)).toBeVisible();
  }
  await expect(page.getByText(/字母朋友都找到了/)).toBeVisible();
  await page.getByRole("button", { name: "再玩一遍" }).press("Enter");
  await expect(board).toBeFocused();
  await expect(board.locator("[lang=en]")).toHaveCount(0);

  await card(0).press("Enter");
  await card(1).press("Enter");
  await page.getByRole("button", { name: "U–Z", exact: true }).click();
  await page.keyboard.press("Tab");
  await expect(card(0)).toBeFocused();
  await page.keyboard.press("Enter");
  await page.clock.runFor(1600);
  await expect(card(0)).toHaveAccessibleName("第 1 张，小写 u");
  await expect(page.getByText("已配 0 / 6 对")).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(card(1)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText("这两张还不是一对。")).toBeVisible();
  await page.getByRole("button", { name: "送字母信" }).click();
  await page.clock.runFor(1600);
  await expect(board).toHaveCount(0);
  await expect(page.getByText("已送 0 / 6 封")).toBeVisible();
  await expect(page.locator(".letter-footer .progress-feedback")).toBeEmpty();
});

test("number matching retains progress after a wrong pair and supports the smallest screen", async ({ page }) => {
  await page.setViewportSize({ width: 280, height: 760 });
  await page.goto("/#/data");
  await page.getByRole("link", { name: /数字找朋友/ }).click();
  await page.getByRole("button", { name: "7–10", exact: true }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(280);
  expect(await page.locator(".match-row").evaluateAll((rows) => rows.every((row) => {
    const bounds = row.getBoundingClientRect();
    const cards = Array.from(row.querySelectorAll("button"), (button) => button.getBoundingClientRect());
    return cards.every((card, index) => card.width >= 44 && card.height >= 44
      && card.right <= bounds.right && (!index || cards[index - 1].right <= card.left));
  }))).toBe(true);
  await page.getByRole("button", { name: "数字 10", exact: true }).press("Enter");
  await page.getByRole("button", { name: "7 个圆点", exact: true }).press("Enter");
  await expect(page.locator(".match-postmark")).toHaveCount(0);
  for (const count of [7, 8, 9, 10]) {
    const stamp = page.getByRole("button", { name: `数字 ${count}`, exact: true });
    const sack = page.getByRole("button", { name: `${count} 个圆点`, exact: true });
    await expect(sack.locator(".practice-dots i")).toHaveCount(count);
    await stamp.click();
    await sack.click();
    await expect(stamp.locator(".match-postmark")).toBeVisible();
    await expect(sack.locator(".match-postmark")).toBeVisible();
  }
  await expect(page.getByText("都配对成功啦！")).toBeVisible();
  await page.getByRole("button", { name: "再玩一遍" }).click();
  await expect(page.getByText("已配 0 / 4 对")).toBeVisible();
  await expect(page.locator(".match-postmark")).toHaveCount(0);
});

test("orchard counts each fruit once, checks the answer and rotates fruit scenes", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    window.orchardFlights = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (keyframes, options) {
      if (this.hasAttribute("data-picked")) window.orchardFlights.push(keyframes[0].transform);
      return animate.call(this, keyframes, options);
    };
  });
  await page.goto("/#/data/orchard-counting");
  await page.getByRole("button", { name: "7–10", exact: true }).click();
  const basket = page.locator(".orchard-basket");
  const picking = page.locator(".orchard-picking");
  const firstFruit = await picking.getAttribute("data-fruit");
  const pieces = picking.getByRole("button");
  const total = await pieces.count();
  const choices = page.getByRole("group", { name: "选择总数" }).getByRole("button");
  await expect(choices.first()).toBeDisabled();
  await page.locator(".orchard-leaves, .orchard-basket-art").evaluateAll((images) => (
    Promise.all(images.map((image) => image.decode()))
  ));

  await pieces.first().press("Enter");
  await pieces.first().press("Enter");
  await expect(basket).toHaveAccessibleName(/篮子里已有 1 个/);
  await expect.poll(() => page.evaluate(() => window.orchardFlights)).toEqual([expect.stringMatching(/^translate\(/)]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (let index = 1; index < total; index += 1) await pieces.nth(index).click();
  await expect(basket).toHaveAccessibleName(new RegExp(`篮子里已有 ${total} 个`));
  expect(await page.evaluate(() => window.orchardFlights)).toHaveLength(1);

  const correct = page.getByRole("button", { name: String(total), exact: true });
  await choices.filter({ hasNotText: new RegExp(`^${total}$`) }).first().click();
  await expect(page.getByText("再数数篮子里的果子。")).toBeVisible();
  await correct.click();
  await page.getByRole("button", { name: "摘下一篮" }).click();
  await expect(picking).not.toHaveAttribute("data-fruit", firstFruit);
  await expect(basket).toHaveAccessibleName(/篮子里已有 0 个/);
});

test("tracing handles a continuous stroke, colours it, and provides a keyboard path", async ({ page }) => {
  await page.goto("/#/explore/colour-it");
  await page.getByRole("button", { name: "三角形", exact: true }).click();
  await page.getByRole("button", { name: "蓝色", exact: true }).click();
  const paper = page.getByRole("img", { name: "描画三角形" });
  const box = await paper.boundingBox();
  const position = (x, y) => ({ x: box.x + x / 240 * box.width, y: box.y + y / 200 * box.height });
  const top = position(120, 39);
  const blank = await paper.evaluate((canvas) => canvas.toDataURL());
  for (let click = 0; click < 4; click += 1) await page.mouse.click(top.x, top.y);
  const outside = position(32, 39);
  await page.mouse.move(outside.x, outside.y);
  await page.mouse.down();
  await page.mouse.move(top.x, top.y, { steps: 10 });
  await page.mouse.up();
  expect(await paper.evaluate((canvas) => canvas.toDataURL())).toEqual(blank);
  await page.mouse.move(top.x, top.y);
  await page.mouse.down();
  for (const [x, y] of [[181, 157], [59, 157], [120, 39]]) {
    const point = position(x, y);
    await page.mouse.move(point.x, point.y, { steps: 15 });
  }
  await page.mouse.up();
  await expect(page.getByText("三角形描好啦！")).toBeVisible();
  const getFill = () => paper.evaluate((canvas) => Array.from(canvas.getContext("2d").getImageData(240, 200, 1, 1).data));
  const blueFill = await getFill();
  await page.getByRole("button", { name: "红色", exact: true }).click();
  expect(await getFill()).not.toEqual(blueFill);

  await page.getByRole("button", { name: "数字", exact: true }).click();
  await page.getByRole("button", { name: "1", exact: true }).click();
  const advance = page.getByRole("button", { name: "描下一段" });
  for (let step = 0; step < 20 && await advance.isEnabled(); step += 1) await advance.press("Enter");
  await expect(page.getByText("1描好啦！")).toBeVisible();
  await page.getByRole("button", { name: "重新描" }).click();
  await expect(page.getByText("第 1 / 2 笔")).toBeVisible();
});

test("tracing a second stroke requires a fresh pointer gesture", async ({ page }) => {
  await page.goto("/#/explore/colour-it");
  await page.getByRole("button", { name: "数字", exact: true }).click();
  await page.getByRole("button", { name: "1", exact: true }).click();
  const box = await page.getByRole("img", { name: "描画1" }).boundingBox();
  const moveTo = (x, y) => page.mouse.move(box.x + x / 240 * box.width, box.y + y / 200 * box.height, { steps: 12 });

  await moveTo(88, 68);
  await page.mouse.down();
  await moveTo(121, 43);
  await moveTo(121, 157);
  await expect(page.getByText("第 2 / 2 笔")).toBeVisible();
  await moveTo(88, 157);
  await moveTo(155, 157);
  await page.mouse.up();
  await expect(page.getByText("第 2 / 2 笔")).toBeVisible();

  await moveTo(88, 157);
  await page.mouse.down();
  await moveTo(155, 157);
  await page.mouse.up();
  await expect(page.getByText("1描好啦！")).toBeVisible();
});

test("all five new games load local assets and respond from the offline file", async ({ page, context }) => {
  await context.setOffline(true);
  const index = new URL("../dist/index.html", import.meta.url).href;
  const requests = [];
  page.on("request", (request) => { if (/^https?:/.test(request.url())) requests.push(request.url()); });
  const games = [
    ["explore/forest-puzzle", "森林拼图", "16 块"],
    ["explore/colour-it", "邮票描画室", "字母"],
    ["english/letter-match", "字母找朋友", "U–Z"],
    ["data/number-match", "数字找朋友", "7–10"],
    ["data/orchard-counting", "数数果园", "7–10"],
  ];
  for (const [route, title, option] of games) {
    await page.goto(`${index}#/${route}`);
    await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
    await page.getByRole("button", { name: option, exact: true }).click();
    await expect(page.getByRole("button", { name: option, exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect.poll(() => page.locator(".game-surface img").evaluateAll(
      (images) => images.every((image) => image.complete && image.naturalWidth > 0),
    )).toBe(true);
    if (route === "english/letter-match") {
      const envelopeArt = await page.locator(".letter-envelope").evaluate(async (envelope) => {
        const image = new Image();
        image.src = getComputedStyle(envelope).backgroundImage.match(/url\("([^"]+)"\)/)?.[1];
        await image.decode();
        return new URL(image.src).pathname.split("/").at(-1);
      });
      expect(envelopeArt).toBe("stamp-envelope.webp");
      await page.getByRole("button", { name: "翻牌挑战", exact: true }).click();
      await page.getByRole("button", { name: "翻开第 1 张卡", exact: true }).click();
      await expect(page.getByRole("button", { name: /^第 1 张，[大小]写/ })).toBeVisible();
    } else if (route === "data/number-match") {
      const art = await page.locator(".match-card").evaluateAll(async (cards) => {
        const sources = new Set(cards.map((card) => getComputedStyle(card).backgroundImage.match(/url\("([^"]+)"\)/)?.[1]));
        return Promise.all([...sources].map(async (source) => {
          const image = new Image();
          image.src = source;
          await image.decode();
          return new URL(image.src).pathname.split("/").at(-1);
        }));
      });
      expect(art).toEqual(["number-stamp.webp", "sorting-sack.webp"]);
    }
  }
  expect(requests).toEqual(["https://hm.baidu.com/hm.js?32e3bd0d022ce33b0ef95022dccafd6f"]);
});
