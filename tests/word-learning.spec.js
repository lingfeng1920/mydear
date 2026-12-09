import { expect, test } from "@playwright/test";
import { animalTopics, giftTopics } from "../src/games/shared/vocabulary/words.js";
import { vocabularyLevels } from "../src/games/word-learning/levels.js";

const offline = new URL("../dist/index.html", import.meta.url).href;

test("all sixty vocabulary pictures and pronunciations are local and games share the selected topic", async ({ page, context }) => {
  test.setTimeout(60000);
  const topics = vocabularyLevels.flatMap(({ topics }) => topics);
  const curriculum = topics.flatMap(({ words }) => words);
  expect(vocabularyLevels.map(({ topics }) => topics.length)).toEqual([4, 4, 4]);
  expect(topics.map(({ words }) => words.length)).toEqual(Array(12).fill(5));
  expect(new Set(curriculum).size).toBe(60);
  expect(curriculum).toEqual(expect.arrayContaining([...animalTopics, ...giftTopics].flatMap(({ words }) => words)));

  await context.setOffline(true);
  await page.addInitScript(() => {
    window.successfulWordClips = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = async function () {
      const source = this.src;
      await play.call(this);
      window.successfulWordClips.push(source);
    };
  });
  const external = [];
  page.on("request", (request) => {
    if (/^https?:/.test(request.url())) external.push(request.url());
  });
  await page.goto(`${offline}#/english`);
  await page.getByRole("link", { name: /分级单词册/ }).click();

  const playsFor = (word) => page.evaluate((name) => window.successfulWordClips.filter((url) =>
    url.startsWith("file:") && new URL(url).pathname.endsWith(`/${name}.wav`),
  ).length, word);
  const topicPicker = page.getByRole("group", { name: "词汇主题" });
  for (const level of vocabularyLevels) {
    await page.getByRole("button", { name: level.label, exact: true }).click();
    await expect(topicPicker.getByRole("button")).toHaveCount(4);
    await expect(topicPicker.getByRole("button", { name: level.topics[0].label, exact: true })).toHaveAttribute("aria-pressed", "true");
    for (const topic of level.topics) {
      await topicPicker.getByRole("button", { name: topic.label, exact: true }).click();
      const cards = page.getByRole("group", { name: `${topic.label}单词` }).getByRole("button");
      await expect(cards).toHaveCount(5);
      await expect.poll(() => cards.locator("img").evaluateAll((images) =>
        images.length === 5 && images.every((image) => image.complete && image.naturalWidth >= 128),
      )).toBe(true);
      for (const word of topic.words) {
        await page.getByRole("button", { name: new RegExp(`，${word}$`) }).press("Enter");
        await expect.poll(() => playsFor(word)).toBe(1);
      }
    }
  }

  await page.getByRole("button", { name: "重听", exact: true }).click();
  await expect.poll(() => playsFor("telescope")).toBe(2);
  await topicPicker.getByRole("button", { name: "天气观察" }).click();
  await page.getByRole("link", { name: "返回游戏菜单" }).click();
  await expect(page.getByRole("link", { name: /分级单词册/ })).toBeFocused();

  await page.getByRole("link", { name: /单词翻翻乐/ }).click();
  await expect(page.getByRole("button", { name: "挑战", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(topicPicker.getByRole("button", { name: "天气观察" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#memory-rainbow-word")).toBeVisible();
  await expect(page.getByRole("group", { name: /翻牌区/ }).getByRole("button")).toHaveCount(8);
  await topicPicker.getByRole("button", { name: "生活用品" }).click();
  await expect(page.locator("#memory-rainbow-word")).toHaveCount(0);
  await page.getByRole("link", { name: "返回游戏菜单" }).click();
  await page.getByRole("link", { name: /单词拼拼乐/ }).click();
  await expect(topicPicker.getByRole("button", { name: "生活用品" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("img", { name: "背包" })).toBeVisible();
  await expect(page.getByRole("group", { name: "可选字母" }).getByRole("button")).toHaveCount(10);
  expect(external).toEqual(["https://hm.baidu.com/hm.js?32e3bd0d022ce33b0ef95022dccafd6f"]);
});

test("word memory supports silent picture hints, wrong turns, and level-sized decks", async ({ page }) => {
  await page.goto("/#/english/word-memory");
  const board = page.getByRole("group", { name: /翻牌区/ });
  const card = (id) => board.locator(`#memory-${id}`);
  await expect(board.getByRole("button")).toHaveCount(4);
  await page.getByRole("button", { name: "声音", exact: true }).click();

  await card("cat-word").press("Enter");
  await expect(card("cat-word").locator("img")).toBeVisible();
  await card("dog-picture").click();
  await expect(page.getByText("这两张不成对，记住位置再试。")).toBeVisible();
  await expect(card("dog-picture")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(card("cat-word")).toHaveAttribute("data-face", "back");
  await expect(card("dog-picture")).toBeFocused();

  for (const word of ["cat", "dog"]) {
    await card(`${word}-picture`).click();
    await card(`${word}-word`).press("Enter");
  }
  await expect(page.getByText("这组单词都配对啦！")).toBeVisible();
  await expect(page.getByRole("button", { name: "再玩这组" })).toBeFocused();
  await page.getByRole("button", { name: "换一组词" }).click();
  await expect(board).toHaveAccessibleName("翻牌区，第 2 / 3 组");
  await expect(card("fish-word")).toBeVisible();
  for (const words of [["bird", "fish"], ["bear", "cat"]]) {
    for (const word of words) {
      await card(`${word}-picture`).click();
      await card(`${word}-word`).press("Enter");
    }
    if (words[0] === "bird") await page.getByRole("button", { name: "换一组词" }).click();
  }
  await page.getByRole("button", { name: "下一个主题" }).click();
  await expect(page.getByRole("button", { name: "水果小店", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(card("apple-word")).toBeVisible();

  for (const [level, pairs] of [["进阶", 3], ["挑战", 4]]) {
    await page.getByRole("button", { name: level, exact: true }).click();
    await expect(board.getByRole("button")).toHaveCount(pairs * 2);
    await expect(page.getByText(`已配 0 / ${pairs} 对`)).toBeVisible();
  }
});

test("a wrong pair stays in view on a short touch screen and tapping a new card continues", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 320, height: 568 }, hasTouch: true });
  try {
    const page = await context.newPage();
    await page.goto("/#/english/word-memory");
    const board = page.getByRole("group", { name: /翻牌区/ });
    const cards = board.getByRole("button");
    const positions = await cards.evaluateAll((nodes) => nodes.map((node) => node.id));
    const mismatch = positions.findIndex((id) => id.split("-")[1] !== positions[0].split("-")[1]);
    const other = cards.nth(mismatch);
    await board.evaluate((element) => {
      window.scrollTo({ top: window.scrollY + element.getBoundingClientRect().top - 120, behavior: "instant" });
    });
    const tapInPlace = async (card) => {
      await expect(card).toBeInViewport({ ratio: 1 });
      const { x, y, width, height } = await card.boundingBox();
      await page.touchscreen.tap(x + width / 2, y + height / 2);
    };
    await tapInPlace(cards.first());
    await expect(cards.first()).not.toHaveAttribute("data-face", "back");
    const scroll = await page.evaluate(() => window.scrollY);
    await tapInPlace(other);
    await expect(cards.first()).toHaveAttribute("data-mismatch", "true");
    expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
    await expect(cards.first()).toBeInViewport({ ratio: .8 });
    await expect(other).toBeInViewport({ ratio: .8 });
    await tapInPlace(board.locator(".word-memory-card[data-face='back']").first());
    await expect(page.locator(".word-memory-card[data-mismatch]")).toHaveCount(0);
    await expect(page.locator(".word-memory-card:not([data-face='back'])")).toHaveCount(1);
  } finally {
    await context.close();
  }
});

test("spelling rejects wrong letters, supports repeats and reaches the end of a challenge topic", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/#/english/word-builder");
  await page.getByRole("button", { name: "挑战", exact: true }).click();
  const area = page.locator(".word-builder-tiles");
  const slots = page.locator(".word-builder-slot");
  const letter = (name) => area.getByRole("button", { name, exact: true }).first();
  const hint = page.getByRole("button", { name: "拼写提示", exact: true });

  await hint.click();
  await expect(slots.first()).toHaveText("·");
  await letter("u").click();
  await letter("u").click();
  await expect(page.getByText("试试下一格的字母。")).toBeVisible();
  await expect(slots.first()).toHaveText("t");
  await expect(slots.first()).not.toHaveAttribute("data-filled", "true");
  await hint.click();

  await page.getByRole("button", { name: "缤纷果园", exact: true }).click();
  const words = vocabularyLevels.at(-1).topics[1].words;
  for (const [index, word] of words.entries()) {
    await expect(area.getByRole("button")).toHaveCount(word.length + 2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    for (const character of word) await letter(character).press("Enter");
    await expect(page.locator(".word-builder-slot[data-filled='true']")).toHaveCount(word.length);
    const next = page.getByRole("button", { name: index === words.length - 1 ? "完成这个主题" : "下一个词" });
    await expect(next).toBeFocused();
    await next.press("Enter");
  }
  await expect(page.getByText("这个主题的单词都拼好啦！")).toBeVisible();
  await page.getByRole("button", { name: "再拼一轮" }).press("Enter");
  await expect(page.getByText("第 1 / 5 个词")).toBeVisible();
});
