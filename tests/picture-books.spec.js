import { expect, test } from "@playwright/test";

const offlineShelf = new URL("../dist/index.html#/storybook", import.meta.url).href;
const books = [
  ["龟兔赛跑", "hare-and-tortoise", "乌龟到终点啦", "兔子睡觉的时候，乌龟在做什么？"],
  ["乌鸦喝水", "crow-and-pitcher", "喝到水啦", "放进小石子之后，水往哪儿去了？"],
  ["狮子和小老鼠", "lion-and-mouse", "我也能帮你", "小老鼠用什么帮狮子解开了绳网？"],
  ["北风和太阳", "wind-and-sun", "到树下歇一歇", "北风吹来的时候，他为什么把斗篷裹得更紧？"],
  ["蚂蚁和鸽子", "ant-and-dove", "这回我帮你", "鸽子用什么把蚂蚁送回了岸边？"],
  ["狐狸和鹳", "fox-and-stork", "我们一起喝", "为什么狐狸和鹳要用不同的容器喝汤？"],
  ["城里老鼠和乡下老鼠", "town-and-country-mouse", "乡下真安静", "乡下老鼠为什么想回家吃饭？"],
  ["一捆树枝", "bundle-of-sticks", "一块儿抬回家", "小松鼠最后是怎么把篮子带回家的？"],
];
const longBooks = [
  ["风把信吹到哪儿了", "windblown-letter", "草地上的点心", "从松鼠指路到小鸭推信，谁做了什么，才让信送到了小兔家？"],
  ["小刺猬的月光剧场", "moonlight-theater", "谢谢大家来看戏", "纸小鱼往灯边移时，鱼影怎么变？三个伙伴后来怎么让影子看得更清楚？"],
];

test.use({ viewport: { width: 320, height: 740 }, hasTouch: true });

test("窄屏离线打开每本绘本，点下一页会朗读，读完可重读", async ({ page, context }) => {
  await context.setOffline(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 480 });
  await page.goto(offlineShelf);
  const youngerShelf = page.getByRole("region", { name: "1–3 岁" });
  await expect(youngerShelf.getByRole("list").getByRole("link")).toHaveCount(books.length + 1);
  await expect(youngerShelf.getByRole("link", { name: "小狐狸送出最后一封晚安信" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  for (const [title, id, ending, question] of books) {
    const cover = youngerShelf.getByRole("link", { name: title, exact: true });
    await cover.tap();
    await expect(page.getByRole("heading", { name: title })).toBeFocused();
    await expect(page.locator(".story-opening")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "上一页" })).toBeDisabled();
    const audio = page.locator(".picture-book audio");

    for (let number = 1; number <= 4; number += 1) {
      const illustration = page.locator(".picture-art");
      await expect(page.getByText(`第 ${number} 页 / 共 4 页`)).toBeVisible();
      await expect(illustration).toHaveAttribute("src", new RegExp(`${id}/${number}\\.webp$`));
      await expect.poll(() => illustration.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
      await expect(illustration).toBeInViewport({ ratio: 1 });
      await expect(audio).toHaveAttribute("src", new RegExp(`${id}/${number}\\.wav\\?v=xiaoxiao$`));
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
      if (number === 4) await expect(page.getByRole("heading", { name: ending })).toBeFocused();

      if (number === 1) {
        await expect(audio).toHaveJSProperty("paused", true);
      } else {
        await expect.poll(() => audio.evaluate((player) => player.currentTime)).toBeGreaterThan(0.1);
        await expect(page.getByRole("button", { name: "暂停旁白" })).toBeVisible();
      }
      if (number < 4) {
        const previousAudio = await audio.elementHandle();
        await page.getByRole("button", { name: "下一页" }).tap();
        expect(await previousAudio.evaluate((player) => player.paused)).toBe(true);
      }
    }

    await expect(page.getByText(question)).toBeVisible();
    await page.getByRole("button", { name: "从头读" }).tap();
    await expect(page.getByText("第 1 页 / 共 4 页")).toBeVisible();
    await expect(page.locator(".picture-art")).toBeInViewport({ ratio: 1 });
    await expect(audio).toHaveJSProperty("paused", true);
    await page.getByRole("button", { name: "听这一页" }).tap();
    await expect.poll(() => audio.evaluate((player) => player.currentTime)).toBeGreaterThan(0.1);
    await page.getByRole("link", { name: "回书架" }).tap();
    await expect(cover).toBeFocused();
  }
});

test("可跳到 4–6 岁书架，两本长篇离线逐页朗读到第 10 页", async ({ page, context }) => {
  await context.setOffline(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 480 });
  await page.goto(offlineShelf);

  const olderShelf = page.getByRole("region", { name: "4–6 岁" });
  const olderHeading = olderShelf.getByRole("heading", { name: "4–6 岁" });
  await page.getByRole("navigation", { name: "按年龄找故事" }).getByRole("button", { name: "4–6 岁" }).tap();
  await expect(olderHeading).toBeFocused();
  await expect(olderHeading).toBeInViewport({ ratio: 1 });
  await expect(olderShelf.getByRole("list").getByRole("link")).toHaveCount(longBooks.length);

  for (const [title, id, ending, question] of longBooks) {
    const cover = olderShelf.getByRole("link", { name: title, exact: true });
    await cover.tap();
    await expect(page.getByRole("heading", { name: title })).toBeFocused();
    const art = page.locator(".picture-art");
    const audio = page.locator(".picture-book audio");
    await page.getByRole("button", { name: "听这一页" }).tap();

    for (let number = 1; number <= 10; number += 1) {
      await expect(page.getByText(`第 ${number} 页 / 共 10 页`)).toBeVisible();
      await expect(art).toHaveAttribute("src", new RegExp(`${id}/${number}\\.webp$`));
      await expect.poll(() => art.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
      await expect(audio).toHaveAttribute("src", new RegExp(`${id}/${number}\\.wav\\?v=xiaoxiao$`));
      await expect.poll(() => audio.evaluate((player) => player.currentTime)).toBeGreaterThan(0.1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
      if (number < 10) await page.getByRole("button", { name: "下一页" }).tap();
    }

    await expect(page.getByRole("heading", { name: ending })).toBeFocused();
    await expect(page.getByText(question)).toBeVisible();
    await page.getByRole("button", { name: "从头读" }).tap();
    await expect(page.getByText("第 1 页 / 共 10 页")).toBeVisible();
    await expect(audio).toHaveJSProperty("paused", true);
    await page.getByRole("link", { name: "回书架" }).tap();
    await expect(cover).toBeFocused();
    await expect(cover).toBeInViewport();
  }
});

test("直达绘本支持键盘翻页、暂停旁白、声音开关和离页停播", async ({ page }) => {
  await page.goto("/#/storybook/crow-and-pitcher");
  const heading = page.getByRole("heading", { name: "乌鸦喝水" });
  const audio = page.locator(".picture-book audio");
  await expect(heading).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("heading", { name: "够不到水" })).toBeFocused();
  await expect.poll(() => audio.evaluate((player) => player.currentTime)).toBeGreaterThan(0.1);
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("heading", { name: "找到一只水罐" })).toBeFocused();

  await page.getByRole("button", { name: "听这一页" }).click();
  await expect.poll(() => audio.evaluate((player) => player.currentTime)).toBeGreaterThan(0.1);
  await page.getByRole("button", { name: "暂停旁白" }).click();
  await expect(audio).toHaveJSProperty("paused", true);
  const pausedAt = await audio.evaluate((player) => player.currentTime);
  await page.getByRole("button", { name: "声音" }).click();
  await expect(audio).toHaveJSProperty("muted", true);
  await page.getByRole("button", { name: "听这一页" }).click();
  await expect(audio).toHaveJSProperty("muted", false);
  await expect.poll(() => audio.evaluate((player) => player.currentTime)).toBeGreaterThan(pausedAt + 0.1);
  const currentAudio = await audio.elementHandle();
  await page.getByRole("link", { name: "回书架" }).click();
  expect(await currentAudio.evaluate((player) => player.paused)).toBe(true);

  await page.goBack();
  await expect(heading).toBeVisible();
  await expect(audio).toHaveJSProperty("paused", true);
});

test("点击插画后仍可用方向键翻页，横屏下读到的新标题可见", async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 375 });
  await page.goto("/#/storybook/crow-and-pitcher");
  await page.locator(".picture-art").click();
  await expect(page.locator("body")).toBeFocused();

  await page.keyboard.press("ArrowRight");
  const secondPage = page.getByRole("heading", { name: "够不到水" });
  await expect(secondPage).toBeFocused();
  await expect(secondPage).toBeInViewport({ ratio: 1 });

  await page.getByRole("button", { name: "上一页" }).press("Enter");
  const firstPage = page.getByRole("heading", { name: "找到一只水罐" });
  await expect(firstPage).toBeFocused();
  await expect(firstPage).toBeInViewport({ ratio: 1 });
});

test("静音翻页保持安静，再打开声音后可自动朗读下一页", async ({ page }) => {
  await page.goto("/#/storybook/lion-and-mouse");
  const sound = page.getByRole("button", { name: "声音" });
  const audio = page.locator(".picture-book audio");
  await sound.tap();
  await page.getByRole("button", { name: "下一页" }).tap();
  await expect(page.getByRole("heading", { name: "小老鼠回家了" })).toBeVisible();
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  await expect(audio).toHaveJSProperty("paused", true);
  await expect(audio).toHaveJSProperty("currentTime", 0);
  await sound.tap();
  await page.getByRole("button", { name: "下一页" }).tap();
  await expect(audio).toHaveJSProperty("muted", false);
  await expect.poll(() => audio.evaluate((player) => player.currentTime)).toBeGreaterThan(0.1);
});

test("翻页旁白自动播放失败时可以继续读，并能重试当页", async ({ page }) => {
  await page.route(/\/lion-and-mouse\/2\.wav\?v=xiaoxiao$/, (route) => route.abort(), { times: 1 });
  await page.goto("/#/storybook/lion-and-mouse");
  await page.getByRole("button", { name: "下一页" }).click();
  await expect(page.getByText("旁白暂不可用，可以继续翻页阅读。")).toBeVisible();
  await expect(page.getByRole("heading", { name: "小老鼠回家了" })).toBeVisible();
  await expect(page.getByRole("button", { name: "下一页" })).toBeEnabled();
  await page.getByRole("button", { name: "听这一页" }).click();
  await expect(page.getByText("旁白暂不可用，可以继续翻页阅读。")).toHaveCount(0);
  await expect.poll(() => page.locator(".picture-book audio").evaluate((player) => player.currentTime)).toBeGreaterThan(0.1);
});
