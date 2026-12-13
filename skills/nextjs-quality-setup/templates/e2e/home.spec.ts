import { expect, test } from "@playwright/test";

test("a home abre", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.ok()).toBe(true);
});
