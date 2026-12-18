import { expect, test } from "@playwright/test";

test("login validation and signup navigation work in the deployed app", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Secure Login")).toBeVisible();
  await expect(page.locator('input[type="email"]')).toBeVisible();
  await expect(page.locator('input[type="password"]')).toBeVisible();

  await page.getByRole("button", { name: /Sign In/ }).click();
  await expect(page.getByText("Please enter email and password.")).toBeVisible();

  await page.getByRole("button", { name: /Don't have an account\? Sign up/ }).click();
  await expect(page.locator(".nlc-signup-card .font-garamond").filter({ hasText: "Create Account" })).toBeVisible();
  await page.getByRole("button", { name: "Back to Login" }).click();
  await expect(page.getByText("Secure Login")).toBeVisible();
});

test("login layout stacks without horizontal overflow at mobile width", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  const layout = await page.evaluate(() => {
    const rect = (selector: string) => {
      const element = document.querySelector(selector);
      if (!element) throw new Error(`Missing layout element: ${selector}`);
      const bounds = element.getBoundingClientRect();
      return { width: bounds.width, top: bounds.top, bottom: bounds.bottom };
    };
    return {
      viewport: window.innerWidth,
      document: document.documentElement.scrollWidth,
      brand: rect(".nlc-login-brand-panel"),
      form: rect(".nlc-login-form-panel"),
      card: rect(".nlc-login-card"),
      signup: rect(".nlc-login-signup"),
    };
  });

  expect(layout.document).toBeLessThanOrEqual(layout.viewport + 1);
  expect(layout.brand.width).toBeGreaterThanOrEqual(layout.viewport - 2);
  expect(layout.form.width).toBeGreaterThanOrEqual(layout.viewport - 2);
  expect(layout.card.width).toBeLessThanOrEqual(layout.viewport - 24);
  expect(layout.signup.top).toBeGreaterThanOrEqual(layout.card.bottom);
});

test("signup card fits the mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/signup");
  await expect(page.locator(".nlc-signup-card .font-garamond").filter({ hasText: "Create Account" })).toBeVisible();

  const metrics = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
    card: document.querySelector(".nlc-signup-card")?.getBoundingClientRect().width ?? 0,
  }));
  expect(metrics.document).toBeLessThanOrEqual(metrics.viewport + 1);
  expect(metrics.card).toBeLessThanOrEqual(metrics.viewport - 24);
});
