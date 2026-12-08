import { expect, test } from "@playwright/test";

const offlinePage = new URL("../dist/index.html", import.meta.url).href;

function heading(page, name) {
  return page.getByRole("heading", { level: 1, name });
}

async function enterGame(page, subject, game) {
  await page.goto("/");
  await page.getByRole("link", { name: new RegExp(subject) }).press("Enter");
  await expect(heading(page, subject)).toBeFocused();
  await page.locator(`#game-${game}`).press("Enter");
}

async function clickNext(page) {
  const next = page.locator("#next");
  await expect(next).toBeFocused();
  await next.press("Enter");
}

async function restartAndReturn(page, replayTitle, game) {
  await page.getByRole("button", { name: "再玩一遍" }).click();
  await expect(heading(page, replayTitle)).toBeFocused();
  await page.getByRole("link", { name: "返回游戏菜单", exact: true }).press("Enter");
  await expect(page.locator(`#game-${game}`)).toBeFocused();
}

async function observePlayback(page) {
  await page.addInitScript(() => {
    window.playback = [];
    const { play, pause } = HTMLMediaElement.prototype;
    HTMLMediaElement.prototype.play = function () {
      const clip = new URL(this.src).pathname.split("/").at(-1);
      const playing = play.call(this);
      playing.then(() => window.playback.push(`playing:${clip}`), () => {});
      return playing;
    };
    HTMLMediaElement.prototype.pause = function () {
      if (!this.paused) {
        const clip = new URL(this.src).pathname.split("/").at(-1);
        window.playback.push(`paused:${clip}`);
      }
      return pause.call(this);
    };
  });
}

async function expectClip(page, event) {
  await expect.poll(() => page.evaluate(() => window.playback)).toContain(event);
}

test("英语送信支持引导、答错重试、静音和按顺序送信", async ({ page }) => {
  await observePlayback(page);
  await enterGame(page, "学英语", "post-office");
  await expect(heading(page, "先认识小动物")).toBeFocused();
  await page.getByRole("button", { name: "我来试试" }).press("Enter");
  await expect(page.locator("#animal-cat")).toHaveClass(/hint-target/);
  await page.getByRole("button", { name: "小猫" }).press("Enter");
  await expect(page.locator("#practice")).toBeFocused();
  await page.locator("#practice").press("Enter");

  const sound = page.getByRole("button", { name: "声音", exact: true });
  await sound.press("Enter");
  const animalHint = page.getByRole("img", { name: "找一样的小动物：小狗" });
  const wrongAnimal = page.getByRole("button", { name: "小猫" });
  await expect(animalHint).toBeVisible();
  await wrongAnimal.press("Enter");
  await expect(page.locator("#game-hint")).toContainText("再找找");
  await expect(animalHint).toBeVisible();
  await sound.press("Enter");
  await expect(animalHint).toHaveCount(0);
  await expect(page.locator("#game-hint")).toContainText("慢慢找");
  await wrongAnimal.press("Enter");
  await expect(page.locator("#animal-dog")).toHaveClass(/hint-target/);
  for (const animal of ["小狗", "小猫", "小狗"]) {
    await page.getByRole("button", { name: animal }).press("Enter");
    await clickNext(page);
  }

  await expect(heading(page, "按顺序送两封信")).toBeFocused();
  await expectClip(page, "playing:english-route.wav");
  await sound.press("Enter");
  await expect(page.getByRole("img", { name: "找一样的小动物：小猫" })).toBeVisible();
  await page.locator("#animal-dog").press("Enter");
  await expect(page.getByRole("img", { name: "已送 0 / 2 封信" })).toBeVisible();
  await page.evaluate(() => { window.playback = []; });
  await sound.press("Enter");
  await expectClip(page, "playing:english-route.wav");
  await page.locator("#animal-cat").press("Enter");
  await expect(page.getByRole("img", { name: "已送 1 / 2 封信" })).toBeVisible();
  await expect(page.locator("#animal-cat .delivery-flight")).toHaveCSS("animation-name", "delivery-flight");
  await expectClip(page, "playing:dog.wav");
  await sound.press("Enter");
  await expect(animalHint).toBeVisible();
  await page.locator("#animal-dog").press("Enter");
  await expect(page.getByRole("img", { name: "已送 2 / 2 封信" })).toBeVisible();
  await clickNext(page);

  await expect(heading(page, "信都寄出去啦！")).toBeFocused();
  await restartAndReturn(page, "这封信送给谁？", "post-office");
});

test("数学贴邮票支持示范、贴取、数量纠错和重玩", async ({ page }) => {
  await observePlayback(page);
  await enterGame(page, "学数学", "post-office");
  await expect(heading(page, "跟着贴邮票")).toBeFocused();
  await page.getByRole("button", { name: "贴第 2 张邮票" }).press("Enter");
  await expect(page.locator("#practice")).toBeFocused();
  await page.locator("#practice").press("Enter");

  const send = page.getByRole("button", { name: "寄出", exact: true });
  await send.press("Enter");
  await expect(page.locator("#game-hint")).toContainText("还少了");
  await page.locator("#stamp-0").press("Enter");
  await page.locator("#stamp-1").press("Enter");
  await send.press("Enter");
  await expect(page.locator("#slot-1")).toHaveClass(/hint-target/);
  await page.getByRole("button", { name: "第 2 张邮票，点一下取回" }).press("Enter");
  await expect(page.locator("#stamp-1")).toBeFocused();
  await send.press("Enter");
  await clickNext(page);

  for (const target of [2, 3]) {
    await expect(heading(page, `请贴 ${target} 张邮票`)).toBeFocused();
    for (let stamp = 0; stamp < target; stamp += 1) {
      await page.locator(`#stamp-${stamp}`).press("Enter");
    }
    await send.press("Enter");
    await clickNext(page);
  }

  await expect(heading(page, "取回多余的邮票")).toBeFocused();
  await expectClip(page, "playing:math-adjust-1.wav");
  await expect(page.getByRole("group", { name: "信封，已贴 3 张邮票" })).toBeVisible();
  await page.locator("#slot-2").press("Enter");
  await page.locator("#slot-1").press("Enter");
  await expect(page.getByRole("group", { name: "信封，已贴 1 张邮票" })).toBeVisible();
  await send.press("Enter");
  await expect(page.locator(".sent-envelope")).toHaveCSS("animation-name", "envelope-lift");
  await clickNext(page);

  await expect(heading(page, "信都寄出去啦！")).toBeFocused();
  await restartAndReturn(page, "请贴 2 张邮票", "post-office");
});

test("按数字分信支持窄屏上的分拣、比较多少及答错提示", async ({ page }) => {
  await observePlayback(page);
  await page.setViewportSize({ width: 360, height: 740 });
  await enterGame(page, "学数学", "mail-sorting");
  await expectClip(page, "playing:sort-demo.wav");
  await expect(heading(page, "先来分一次信")).toBeFocused();
  await expect(page.getByRole("group", { name: "2 封信", exact: true })).toBeVisible();
  await expect(page.locator("#bag-2")).toHaveClass(/hint-target/);
  await page.locator("#bag-2").press("Enter");
  await expect(page.locator("#practice")).toBeFocused();
  await page.locator("#practice").press("Enter");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);

  await page.locator("#bag-2").press("Enter");
  await expect(page.locator("#game-hint")).toContainText("再数一次");
  await page.locator("#bag-2").press("Enter");
  await expect(page.locator("#bag-1")).toHaveClass(/hint-target/);
  for (const target of [1, 3, 2]) {
    await expect(page.locator(".sorting-letter")).toHaveCount(target);
    await page.locator(`#bag-${target}`).press("Enter");
    await expect(page.locator(`#bag-${target}`)).toHaveClass(/choice-confirmed/);
    await clickNext(page);
  }

  await expect(heading(page, "哪袋里的信更多？")).toBeFocused();
  await expectClip(page, "playing:sort-more.wav");
  await page.getByRole("button", { name: "左边邮袋，1 封信" }).press("Enter");
  await expect(page.locator("#game-hint")).toContainText("比一比");
  await page.getByRole("button", { name: "右边邮袋，3 封信" }).press("Enter");
  await clickNext(page);

  await expect(heading(page, "信都分好啦！")).toBeFocused();
  await expect(page.getByText("分完 4 组信", { exact: true })).toBeVisible();
  await restartAndReturn(page, "这些信进哪个邮袋？", "mail-sorting");
});

test("送礼物支持离线发音、静音看图和重听恢复", async ({ page, context }) => {
  await observePlayback(page);
  await context.setOffline(true);
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(`${offlinePage}#/english/animal-gifts`);
  await expect(heading(page, "先认识两份礼物")).toBeVisible();
  await expect.poll(() => page.locator(".gift-picture").evaluateAll((images) =>
    images.length === 2 && images.every((image) => image.complete && image.naturalWidth > 0),
  )).toBe(true);
  await page.locator("#gift-apple").press("Enter");
  await expectClip(page, "playing:apple.wav");

  const sound = page.getByRole("button", { name: "声音", exact: true });
  await sound.press("Enter");
  await page.locator("#practice").press("Enter");
  const pictureHint = page.getByRole("img", { name: "找一样的礼物：球" });
  await expect(pictureHint).toBeVisible();
  await page.locator("#gift-apple").press("Enter");
  await expect(page.locator("#game-hint")).toContainText("再找找");
  await expect(pictureHint).toBeVisible();
  await page.getByRole("button", { name: "重听" }).press("Enter");
  await expectClip(page, "playing:ball.wav");
  await expect(sound).toHaveAttribute("aria-pressed", "true");
  await expect(pictureHint).toHaveCount(0);
  await expect(page.locator("#game-hint")).toContainText("慢慢找");
  await page.locator("#gift-apple").press("Enter");
  await expect(page.locator("#gift-ball")).toHaveClass(/hint-target/);
  for (const gift of ["ball", "apple", "apple"]) {
    await page.locator(`#gift-${gift}`).press("Enter");
    await expect(page.locator(`#gift-${gift}`)).toHaveClass(/choice-confirmed/);
    await clickNext(page);
  }

  await expect(heading(page, "装两份一样的礼物")).toBeFocused();
  await expectClip(page, "playing:gift-double.wav");
  await page.locator("#gift-ball").press("Enter");
  await expect(page.getByRole("img", { name: "篮子里有 1 / 2 份礼物" })).toBeVisible();
  await expect(page.locator("#next")).toHaveCount(0);
  await page.locator("#gift-apple").press("Enter");
  await expect(page.getByRole("img", { name: "篮子里有 1 / 2 份礼物" })).toBeVisible();
  await page.locator("#gift-ball").press("Enter");
  await expect(page.getByRole("img", { name: "篮子里有 2 / 2 份礼物" })).toBeVisible();
  await clickNext(page);

  await expect(heading(page, "礼物都送到啦！")).toBeFocused();
  await restartAndReturn(page, "小狗想要什么？", "animal-gifts");
});

for (const { game, topic, words, motion } of [
  { game: "post-office", topic: "森林动物", words: ["rabbit", "fox", "bear", "squirrel"], motion: "word-hop" },
  { game: "post-office", topic: "池塘朋友", words: ["duck", "frog", "fish", "turtle"], motion: "word-sail" },
  { game: "animal-gifts", topic: "水果篮", words: ["banana", "orange", "strawberry", "watermelon"], motion: "word-rock" },
  { game: "animal-gifts", topic: "玩具箱", words: ["kite", "train", "drum", "boat"], motion: "word-fly" },
]) {
  test(`扩展词组「${topic}」支持离线看图、发音和完整练习`, async ({ page, context }) => {
    await observePlayback(page);
    await context.setOffline(true);
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto(`${offlinePage}#/english/${game}`);
    const isMail = game === "post-office";
    const choice = (word) => page.locator(`#${isMail ? "animal" : "gift"}-${word}`);
    const sound = page.getByRole("button", { name: "声音", exact: true });
    const topicButton = page.getByRole("button", { name: topic, exact: true });
    await topicButton.press("Enter");
    await expect(topicButton).toHaveAttribute("aria-pressed", "true");
    const pictures = page.locator(".word-art img");
    await expect(pictures).toHaveCount(4);
    await pictures.evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

    for (const word of words) {
      await expect(choice(word).locator('[lang="en"]')).toHaveText(word);
      await page.evaluate(() => { window.playback = []; });
      await choice(word).press("Enter");
      await expectClip(page, `playing:${word}.wav`);
      await expect(choice(word).locator("img")).toHaveCSS("animation-name", /^word-/);
    }
    await sound.press("Enter");
    await choice(words[0]).press("Enter");
    const animatedPicture = choice(words[0]).locator("img");
    await expect(animatedPicture).toHaveCSS("animation-name", motion);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(animatedPicture).toHaveCSS("animation-name", "none");

    if (isMail) {
      await page.locator("#english-guided").press("Enter");
      await choice(words[0]).press("Enter");
    }
    await page.locator("#practice").press("Enter");
    for (const word of words) {
      await expect(page.locator(".word-art")).toHaveCount(3);
      await expect(page.locator('img[alt^="找一样"]')).toHaveAttribute("src", new RegExp(`${word}\\.webp$`));
      await choice(word).press("Enter");
      await expect(choice(word).locator('[lang="en"]')).toHaveText(word);
      await clickNext(page);
    }

    await choice(words[1]).press("Enter");
    await expect(page.locator("#next")).toHaveCount(0);
    await choice(isMail ? words[3] : words[1]).press("Enter");
    await clickNext(page);
    await expect(heading(page, isMail ? "信都寄出去啦！" : "礼物都送到啦！")).toBeFocused();

    await page.getByRole("button", { name: "再玩一遍" }).press("Enter");
    await expect(page.locator('img[alt^="找一样"]')).toHaveAttribute("src", new RegExp(`${words[0]}\\.webp$`));
    for (const word of words) {
      await choice(word).press("Enter");
      await clickNext(page);
    }
    await sound.press("Enter");
    await choice(words[1]).press("Enter");
    await choice(isMail ? words[3] : words[1]).press("Enter");
    await clickNext(page);
    const completionClip = isMail ? "complete.wav" : "gift-complete.wav";
    await expectClip(page, `playing:${completionClip}`);
    await page.getByRole("button", { name: "换个词组" }).press("Enter");
    await expectClip(page, `paused:${completionClip}`);
    await expect(topicButton).toHaveAttribute("aria-pressed", "true");
    const beginner = page.getByRole("button", { name: isMail ? "小宠物" : "入门礼物", exact: true });
    await beginner.press("Enter");
    await expect(beginner).toHaveAttribute("aria-pressed", "true");
    await expect(pictures).toHaveCount(2);
  });
}

test("池塘朋友离线加载更新后的 duck 和 fish 发音", async ({ page, context }) => {
  await observePlayback(page);
  await context.setOffline(true);
  await page.goto(`${offlinePage}#/english/post-office`);
  await page.getByRole("button", { name: "池塘朋友", exact: true }).press("Enter");
  await page.locator("#animal-frog").press("Enter");
  await page.evaluate(() => { window.playback = []; });

  for (const word of ["duck", "fish"]) {
    const request = page.waitForRequest((entry) => new URL(entry.url()).pathname.endsWith(`/${word}.wav`));
    await page.locator(`#animal-${word}`).press("Enter");
    const source = new URL((await request).url());
    expect(source.protocol).toBe("file:");
    expect(source.searchParams.get("v")).toBe("5");
    await expectClip(page, `playing:${word}.wav`);
  }
});

test("四个直接链接均可离线加载，切换游戏会停止上一个语音", async ({ page, context }) => {
  await observePlayback(page);
  await context.setOffline(true);
  const routes = [
    ["/english/post-office", "先认识小动物", "forest-clearing"],
    ["/data/post-office", "跟着贴邮票", "stamp-workshop"],
    ["/data/mail-sorting", "先来分一次信", "riverside-sorting"],
    ["/english/animal-gifts", "先认识两份礼物", "gift-orchard"],
  ];
  for (const [route, title, scene] of routes) {
    await page.goto("about:blank");
    await page.goto(`${offlinePage}#${route}`);
    await expect(heading(page, title)).toBeVisible();
    const background = await page.locator(".game-page").evaluate(async (element) => {
      const url = getComputedStyle(element).backgroundImage.match(/url\("([^"]+)"\)/)?.[1];
      const artwork = new Image();
      artwork.src = url;
      await artwork.decode();
      return new URL(artwork.src).pathname.split("/").at(-1);
    });
    expect(background).toBe(`${scene}.webp`);
  }

  await page.getByRole("button", { name: "重听" }).click();
  await expectClip(page, "playing:gift-demo.wav");
  await page.getByRole("link", { name: "返回游戏菜单", exact: true }).click();
  await expectClip(page, "paused:gift-demo.wav");
  await expect(page.locator("#game-animal-gifts")).toBeFocused();
  await page.locator("#game-post-office").click();
  await expectClip(page, "playing:english-demo.wav");
  await expect(heading(page, "先认识小动物")).toBeFocused();
});

test("减少动态效果时保留作答反馈，停用进场和庆祝动画", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#/data/mail-sorting");
  const firstLetter = page.locator(".sorting-letter").first();
  await expect(firstLetter).toHaveCSS("animation-name", "none");
  await expect(page.locator(".scene-atmosphere")).toBeHidden();
  const correctBag = page.locator("#bag-2");
  await expect(correctBag).toHaveClass(/hint-target/);
  await correctBag.press("Enter");
  await expect(correctBag).toHaveClass(/choice-confirmed/);
  await expect(correctBag.locator(".choice-check")).toHaveCSS("animation-name", "none");

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(firstLetter).toHaveCSS("animation-name", "sort-into-bag");
  await expect(page.locator(".scene-atmosphere span").first()).toHaveCSS("animation-name", "scene-drift");
  await expect(correctBag.locator(".choice-check")).toHaveCSS("animation-name", "post-office-confirm");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator("#practice").press("Enter");
  for (const target of [1, 3, 2]) {
    await page.locator(`#bag-${target}`).press("Enter");
    await clickNext(page);
  }
  await page.locator("#bag-3").press("Enter");
  await clickNext(page);
  const celebration = page.locator(".complete-illustration");
  await expect(heading(page, "信都分好啦！")).toBeFocused();
  await expect(celebration).toHaveCSS("animation-name", "none");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(celebration).toHaveCSS("animation-name", "post-office-finish");
});

test("游戏背景和短 GIF 支持离线加载、通关切换和减少动态效果", async ({ page, context }) => {
  await context.setOffline(true);
  await page.setViewportSize({ width: 320, height: 740 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(`${offlinePage}#/data/mail-sorting`);

  const gamePage = page.locator(".game-page");
  await expect(gamePage).toHaveCSS("background-image", /riverside-sorting\.webp/);
  expect(await gamePage.evaluate(async (element) => {
    const url = getComputedStyle(element).backgroundImage.match(/url\("([^"]+)"\)/)?.[1];
    const artwork = new Image();
    artwork.src = url;
    await artwork.decode();
    return artwork.naturalWidth > 0 && new URL(artwork.src).protocol === "file:";
  })).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  const decoration = page.locator(".scene-decoration img");
  const expectDecoration = async (file) => {
    await expect.poll(() => decoration.evaluate((image) =>
      image.complete && image.naturalWidth > 0 ? new URL(image.currentSrc).pathname.split("/").at(-1) : null,
    )).toBe(file);
  };
  const currentSource = () => decoration.evaluate((image) => image.currentSrc);
  const finishSorting = async (targets, comparison) => {
    for (const target of targets) {
      await page.locator(`#bag-${target}`).press("Enter");
      await clickNext(page);
    }
    await page.locator(`#bag-${comparison}`).press("Enter");
    await clickNext(page);
    await expect(heading(page, "信都分好啦！")).toBeFocused();
  };

  await expectDecoration("airmail.gif");
  const entry = await currentSource();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expectDecoration("airmail.webp");

  await page.locator("#bag-2").press("Enter");
  await page.locator("#practice").press("Enter");
  await finishSorting([1, 3, 2], 3);
  await expectDecoration("delivery-celebration.webp");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expectDecoration("delivery-celebration.gif");
  const celebration = await currentSource();

  await page.locator("#restart").press("Enter");
  await expectDecoration("airmail.gif");
  expect(await currentSource()).not.toBe(entry);
  await expect(page.getByRole("group", { name: "2 封信", exact: true })).toBeVisible();
  await finishSorting([2, 1, 3], 2);
  await expectDecoration("delivery-celebration.gif");
  expect(await currentSource()).not.toBe(celebration);

  await page.locator(".game-bar .back-button").press("Enter");
  await expect(heading(page, "学数学")).toBeVisible();
  await expect(gamePage).toHaveCount(0);
  await expect(decoration).toHaveCount(0);
  await page.locator("#game-mail-sorting").press("Enter");
  await expectDecoration("airmail.gif");
  expect(await currentSource()).not.toBe(entry);
});

test("四关离开之后再进会换下一套题", async ({ page, context }) => {
  await context.setOffline(true);
  const rounds = [
    { route: "/english/post-office", id: "post-office", demo: ["#english-guided", "#animal-cat"],
      first: "找一样的小动物：小狗", second: "找一样的小动物：小猫", role: "img" },
    { route: "/data/post-office", id: "post-office", demo: ["#stamp-1"],
      first: "请贴 1 张邮票", second: "请贴 2 张邮票", role: "heading" },
    { route: "/data/mail-sorting", id: "mail-sorting", demo: ["#bag-2"],
      first: "1 封信", second: "2 封信", role: "group" },
    { route: "/english/animal-gifts", id: "animal-gifts", demo: [],
      first: "小猫想要什么？", second: "小狗想要什么？", role: "heading" },
  ];

  for (const game of rounds) {
    await page.goto("about:blank");
    await page.goto(`${offlinePage}#${game.route}`);
    await page.locator("#sound-switch").press("Enter");

    const startRound = async () => {
      for (const selector of game.demo) await page.locator(selector).press("Enter");
      await page.locator("#practice").press("Enter");
    };
    await startRound();
    await expect(page.getByRole(game.role, { name: game.first, exact: true })).toBeVisible();

    await page.locator(".game-bar .back-button").press("Enter");
    await page.locator(`#game-${game.id}`).press("Enter");
    await startRound();
    await expect(page.getByRole(game.role, { name: game.second, exact: true })).toBeVisible();
  }
});
