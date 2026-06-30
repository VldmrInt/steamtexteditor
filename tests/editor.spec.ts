import { expect, test } from "@playwright/test";

test("edits Steam BBCode with live preview", async ({ page }) => {
  await page.addInitScript(() => window.localStorage.clear());
  await page.goto("/");

  const editor = page.locator("textarea");
  await expect(editor).toBeVisible();
  await expect(page.locator(".steam-preview")).toBeVisible();

  await editor.fill("[h2]Smoke test[/h2]\nText for [b]Steam[/b].");

  await expect(page.locator(".steam-preview h2")).toHaveText("Smoke test");
  await expect(page.locator(".steam-preview strong")).toHaveText("Steam");
  await expect(page.locator(".top-diagnostics")).toContainText("ошибок");

  await editor.fill("[previewimg]123[/previewimg]");
  await expect(page.locator(".top-diagnostics")).toContainText("не работает в обсуждениях");

  await page.getByRole("button", { name: "Руководство" }).click();
  await expect(page.locator(".top-diagnostics")).not.toContainText("не работает в обсуждениях");

  await page.getByRole("button", { name: "Обсуждение" }).click();
  await editor.fill("[h2]Title[/h2]\n[olis]\n[*]Broken list\n[/olis]");
  await expect(page.locator(".top-diagnostics")).toContainText("1 предупрежд");
  await expect(page.locator(".line-highlight")).toHaveCount(1);

  await expect(page.locator(".steam-preview")).toBeVisible();
  await editor.click();
  await page.keyboard.press("Control+A");
  await page.locator(".tool-grid button").nth(3).click();

  await expect(editor).toHaveValue(/\[b]\[h2]Title/);
});
