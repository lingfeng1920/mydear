import { expect, test } from "@playwright/test";

const route = "/#/explore/meteor-postcard";
const correctMeteors = ["01", "02", "04", "05", "06", "07", "09"];
const choice = (page, number) => page.getByRole("button", { name: `流星 ${number}`, exact: true });
const choices = (page) => page.getByRole("group", { name: "按编号选择流星" });
const trail = (page, number) => page.locator(`[data-meteor="${number}"] > line.meteor-hit`);
const badge = (page, number) => page.locator(`rect.meteor-hit[data-meteor="${number}"]`);
const answer = (page) => page.getByRole("img", { name: /^模拟星图答案/ });

test("the workshop postcard reveals the answer only after seven picks and resets for a replay", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /森林工坊/ }).click();
  const gameCard = page.getByRole("link", { name: /星空明信片/ });
  await gameCard.click();
  await expect(page).toHaveURL(/#\/explore\/meteor-postcard$/);
  await expect(page.getByRole("heading", { name: "星空明信片" })).toBeVisible();
  await expect(choices(page).getByRole("button")).toHaveCount(9);
  const submit = page.getByRole("button", { name: "提交答案" });
  await expect(submit).toBeDisabled();

  await trail(page, "06").click();
  await expect(choice(page, "06")).toHaveAttribute("aria-pressed", "true");
  await choice(page, "06").press("Space");
  await expect(page.getByText("已选 0 / 7 条")).toBeVisible();

  for (const number of correctMeteors.slice(0, 6)) await choice(page, number).press("Enter");
  await expect(submit).toBeDisabled();
  await choice(page, "09").press("Enter");
  await expect(submit).toBeEnabled();
  await trail(page, "03").click();
  await expect(choice(page, "03")).toHaveAttribute("aria-pressed", "false");
  await expect(answer(page)).toHaveCount(0);
  await expect(page.getByText("已选 7 / 7 条")).toBeVisible();

  await choice(page, "09").press("Space");
  await expect(submit).toBeDisabled();
  await expect(choice(page, "03")).toBeEnabled();
  await choice(page, "09").press("Space");
  await submit.press("Enter");
  await expect(answer(page)).toBeVisible();
  await expect(answer(page)).toBeFocused();
  await expect(page.getByText("7 条都找对了！")).toBeVisible();
  await expect(choices(page)).toHaveCount(0);
  await expect(trail(page, "01")).toHaveCount(0);

  await page.getByRole("button", { name: "再玩一次" }).press("Enter");
  await expect(choice(page, "01")).toBeFocused();
  await expect(answer(page)).toHaveCount(0);
  await expect(page.getByText("已选 0 / 7 条")).toBeVisible();
  await expect(submit).toBeDisabled();

  await choice(page, "01").click();
  await page.getByRole("link", { name: "返回游戏菜单" }).click();
  await expect(gameCard).toBeFocused();
  await gameCard.click();
  await expect(page.getByText("已选 0 / 7 条")).toBeVisible();
});

test("a double click on submit keeps the answer visible", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(route);
  for (const number of correctMeteors) await choice(page, number).click();
  await page.getByRole("button", { name: "提交答案" }).dblclick();
  await expect(answer(page)).toBeVisible();
  await expect(page.getByRole("button", { name: "再玩一次" })).toBeEnabled();
});

test.describe("touch", () => {
  test.use({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });

  test("touch picks both a trail and its map badge, and a wrong submission still shows the answer", async ({ page }) => {
    await page.goto(route);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);

    await trail(page, "03").tap();
    await expect(choice(page, "03")).toHaveAttribute("aria-pressed", "true");
    await badge(page, "08").tap();
    await expect(choice(page, "08")).toHaveAttribute("aria-pressed", "true");
    for (const number of correctMeteors.slice(0, 5)) await choice(page, number).tap();
    const submit = page.getByRole("button", { name: "提交答案" });
    await submit.scrollIntoViewIfNeeded();
    const bounds = await submit.boundingBox();
    const center = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
    await page.touchscreen.tap(center.x, center.y);
    await page.touchscreen.tap(center.x, center.y);

    await expect(answer(page)).toBeInViewport();
    await expect(page.getByText("找对了 5 / 7 条。")).toBeVisible();
    await expect(page.getByText("03、08", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "再玩一次" }).tap();
    await expect(page.getByText("已选 0 / 7 条")).toBeVisible();
    await expect(choice(page, "08")).toHaveAttribute("aria-pressed", "false");
  });

  test("a badge edge takes priority over a nearby trail on a 280px screen", async ({ page }) => {
    await page.setViewportSize({ width: 280, height: 740 });
    await page.goto(route);
    const bounds = await badge(page, "04").boundingBox();
    await page.touchscreen.tap(bounds.x + bounds.width * .12, bounds.y + bounds.height * .2);
    await expect(choice(page, "04")).toHaveAttribute("aria-pressed", "true");
    await expect(choice(page, "08")).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByText("已选 1 / 7 条")).toBeVisible();
  });
});

test("both postcards render in the offline file build", async ({ context, page }) => {
  await context.setOffline(true);
  await page.goto(new URL("../dist/index.html#/explore/meteor-postcard", import.meta.url).href);
  const puzzle = page.getByRole("img", { name: /^模拟星图，/ });
  await expect.poll(() => puzzle.evaluate((image) => image.naturalWidth)).toBe(1200);
  for (const number of correctMeteors) await choice(page, number).click();
  await page.getByRole("button", { name: "提交答案" }).click();
  await expect.poll(() => answer(page).evaluate((image) => image.naturalWidth)).toBe(1200);
});
