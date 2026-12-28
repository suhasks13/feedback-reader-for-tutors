import { test, expect } from "@playwright/test";

test.use({ launchOptions: { executablePath: process.env.CHROMIUM_PATH } });
for (const width of [1366, 390]) {
  test.describe("Dashboard at " + width + "px", () => {
    test.use({
      viewport: { width, height: 844 },
      hasTouch: width < 500,
      isMobile: width < 500,
    });
    test.beforeEach(async ({ page }) => {
      if (!process.env.TEST_BASE_URL)
        throw new Error("Set TEST_BASE_URL to your running application");
      await page.goto(process.env.TEST_BASE_URL);
      await expect(page.locator("h1")).toHaveText("Welcome back, Alex!");
    });
    test("read, act, reload and reopen", async ({ page }) => {
      const progress = page.locator(".completion-ring b");
      const modal = page.getByRole("dialog");
      await expect(progress).toHaveText("58%");
      await page
        .locator(".record-row")
        .filter({ hasText: "Improve grammar" })
        .click();
      await expect(modal.locator("blockquote")).toHaveText(
        "Your essay contains several grammatical mistakes. Review sentence structure.",
      );
      await expect(modal).toContainText("What this means");
      await expect(modal).toContainText("Suggested improvement");
      await expect(modal.locator(".task-box")).toContainText(
        "Fix grammar in the first two paragraphs",
      );
      await modal.getByRole("button", { name: "Start task" }).click();
      await expect(modal).toContainText("In Progress");
      await modal.getByRole("button", { name: "Mark as completed" }).click();
      await expect(progress).toHaveText("67%");
      await page.reload();
      await expect(progress).toHaveText("67%");
      await expect(page.locator(".recommendation")).toContainText(
        "Show every step",
      );
      await page.getByRole("link", { name: "View progress" }).click();
      await expect(page.locator(".record-row").first()).toContainText(
        "Improve grammar",
      );
      await page.locator(".record-row").first().click();
      await modal.getByRole("button", { name: "Reopen task" }).click();
      await expect(progress).toHaveText("58%");
    });
    test("add verbatim feedback, verify recommendation and find it with all filters", async ({
      page,
    }) => {
      const comment =
        "  Your essay needs more supporting examples.\n\n Keep <this> &  punctuation. ";
      await page.getByRole("button", { name: "Add feedback" }).click();
      const modal = page.getByRole("dialog");
      await modal.getByRole("button", { name: "Add feedback" }).click();
      await expect(modal.getByRole("alert")).toHaveCount(4);
      await modal.locator("[name=title]").fill("Essay support");
      await modal.locator("[name=comment]").fill(comment);
      await modal.locator("[name=subject]").fill("History");
      await modal.locator("[name=source]").selectOption("Tutor Notes");
      await modal.locator("[name=priority]").selectOption("High");
      await modal.locator("[name=date]").fill("2001-01-01");
      await modal.getByRole("button", { name: "Add feedback" }).click();
      await expect(page.locator(".recommendation")).toContainText(
        "Add two relevant examples",
      );
      await page.reload();
      await page.getByRole("link", { name: "View all" }).click();
      await page.getByLabel("Filter feedback").fill("essay");
      for (const [name, value] of Object.entries({
        priority: "High",
        status: "Pending",
        subject: "History",
        source: "Tutor Notes",
      }))
        await page.getByLabel("Filter by " + name).selectOption(value);
      const card = page.locator(".feedback-card");
      await expect(card).toHaveCount(1);
      await card.click();
      expect(await modal.locator("blockquote").textContent()).toBe(comment);
    });
  });
}
