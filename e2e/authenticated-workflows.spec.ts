import { expect, test, type Page } from "@playwright/test";

const accessToken = `e30.${Buffer.from(JSON.stringify({ exp: 4102444800 })).toString("base64url")}.e2e`;
const refreshToken = "nlc-e2e-refresh-token";

async function mockApiForRole(page: Page, role: "ADMIN_STAFF" | "CLIENT_VIEW_ONLY") {
  const requestedPaths: string[] = [];
  await page.route(/\/api\/v1\//, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const apiPathIndex = url.pathname.indexOf("/api/v1/");
    const path = url.pathname.slice(apiPathIndex);
    requestedPaths.push(path);

    if (path === "/api/v1/auth/login" && request.method() === "POST") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          access_token: accessToken,
          refresh_token: refreshToken,
          user: { id: "e2e-user", role, full_name: role === "ADMIN_STAFF" ? "NLC E2E Staff" : "NLC E2E Client" },
        }),
      });
      return;
    }

    if (path === "/api/v1/auth/me" && request.method() === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          user: { id: "e2e-user", role, full_name: role === "ADMIN_STAFF" ? "NLC E2E Staff" : "NLC E2E Client" },
        }),
      });
      return;
    }

    if (path === "/api/v1/companies" && request.method() === "GET") {
      await route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
      return;
    }

    if (path === "/api/v1/companies/dashboard/kpis" && request.method() === "GET") {
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ detail: "Compliance risk aggregates are unavailable while product scoring is disabled." }),
      });
      return;
    }

    if (path === "/api/v1/companies/dashboard/deadlines" && request.method() === "GET") {
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ detail: "Statutory deadlines are unavailable pending rule-level legal validation." }),
      });
      return;
    }

    if (path === "/api/v1/admin/dashboard" && request.method() === "GET") {
      await route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
      return;
    }

    await route.fulfill({
      status: 501,
      contentType: "application/json",
      body: JSON.stringify({ detail: `Unexpected E2E API request: ${request.method()} ${path}` }),
    });
  });
  return requestedPaths;
}

async function signIn(page: Page, email: string) {
  await page.goto("/");
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill("not-a-real-password");
  await page.getByRole("button", { name: /Sign In/ }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: "Your authorised portfolio" })).toBeVisible();
}

test("staff can sign in, open the authorised company list and reach company creation", async ({ page }) => {
  const requestedPaths = await mockApiForRole(page, "ADMIN_STAFF");
  await signIn(page, "staff@example.test");

  await page.getByRole("button", { name: /View companies/ }).click();
  await expect(page.getByText("Authorised portfolio — 0 companies")).toBeVisible();
  await expect(page.getByRole("button", { name: /New Company/ })).toBeVisible();

  await page.getByRole("button", { name: /New Company/ }).click();
  await expect(page.getByText("Add New Company")).toBeVisible();
  expect(requestedPaths).toContain("/api/v1/auth/login");
  expect(requestedPaths).toContain("/api/v1/auth/me");
  expect(requestedPaths).toContain("/api/v1/companies");
});

test("client can open the company list but cannot access staff company creation", async ({ page }) => {
  const requestedPaths = await mockApiForRole(page, "CLIENT_VIEW_ONLY");
  await signIn(page, "client@example.test");

  await page.getByRole("button", { name: /View companies/ }).click();
  await expect(page.getByText("Authorised portfolio — 0 companies")).toBeVisible();
  await expect(page.getByRole("button", { name: /New Company/ })).toHaveCount(0);
  expect(requestedPaths).not.toContain("/api/v1/admin/dashboard");
  expect(requestedPaths).not.toContain("/api/v1/companies/dashboard/kpis");
  expect(requestedPaths).not.toContain("/api/v1/companies/dashboard/deadlines");

  // A hidden button is not an access control: verify direct navigation is guarded too.
  await page.goto("/dashboard/companies/new");
  await expect(page.locator('[role="alert"]').filter({ hasText: "Access denied — company creation is restricted to authorised staff." }).first()).toBeVisible();
});
