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
      const original =
        "She go to the library every morning. She have a favorite book.\n\nThey is reading together after school.";
      const corrected =
        "She goes to the library every morning. She has a favorite book.\n\nThey are reading together after school.";
      await expect(modal).toHaveAccessibleName("Assignment editor");
      const begin = modal.getByRole("button", { name: "Start editing" });
      await expect(begin).toBeDisabled();
      await modal.getByLabel("Original assignment").fill(original);
      await begin.click();
      const revision = modal.getByLabel("Revision text");
      const checks = modal.locator(".check-card");
      await expect(revision).toHaveValue(original);
      await expect(checks).toContainText("3 possible issues", {
        timeout: 15000,
      });
      await expect(
        modal.getByRole("button", { name: "Mark as completed" }),
      ).toBeDisabled();
      await revision.fill(original + " Today.");
      await expect(checks).toContainText("Needs work");
      await checks.getByRole("button", { name: "Use “goes”" }).click();
      await expect(revision).toHaveValue(
        original.replace("She go ", "She goes ") + " Today.",
      );
      await expect(checks).toContainText("2 possible issues");
      await page.reload();
      await page.getByRole("button", { name: "Continue task" }).click();
      await expect(revision).toHaveValue(
        original.replace("She go ", "She goes ") + " Today.",
      );
      await revision.fill(corrected);
      await expect(checks).toContainText("Checks passed", { timeout: 15000 });
      await modal
        .getByRole("button", { name: "Original", exact: true })
        .click();
      await expect(modal.getByLabel("Original text")).toHaveValue(original);
      await expect(modal.getByLabel("Original text")).not.toBeEditable();
      await modal.getByRole("button", { name: "Changes", exact: true }).click();
      await expect(modal.locator("ins").first()).toContainText("goes");
      await expect(modal.locator("del").first()).toContainText("go");
      expect(
        await modal.evaluate((el) => el.scrollWidth <= el.clientWidth),
      ).toBe(true);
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
      await modal.getByRole("button", { name: "View assignment" }).click();
      await expect(revision).toHaveValue(corrected);
      await expect(revision).not.toBeEditable();
      await expect(checks).toContainText("Completed after checks");
      await modal.getByRole("button", { name: "Reopen task" }).click();
      await expect(progress).toHaveText("58%");
    });
    test("dashboard demo, replace confirmation and reset", async ({ page }) => {
      await page.getByRole("button", { name: "Start task" }).click();
      const modal = page.getByRole("dialog");
      await modal.getByRole("button", { name: "Try an example" }).click();
      await expect(modal.getByLabel("Revision text")).toHaveValue(/She go/);
      await modal.getByRole("button", { name: "Replace original" }).click();
      await modal.getByRole("button", { name: "Cancel" }).click();
      await expect(modal.getByLabel("Revision text")).toHaveValue(/She go/);
      await modal.getByRole("button", { name: "Replace original" }).click();
      await modal.getByRole("button", { name: "Clear drafts" }).click();
      await expect(modal.getByLabel("Original assignment")).toHaveValue("");
    });
    test("math task on the action plan rejects an incorrect result", async ({
      page,
    }) => {
      await page.goto(new URL("/plan", page.url()).toString());
      const task = page
        .locator(".task-card")
        .filter({ hasText: "Explain calculations" });
      await task.getByRole("button", { name: "Continue task" }).click();
      const modal = page.getByRole("dialog");
      await modal.getByRole("button", { name: "Try an example" }).click();
      const revision = modal.getByLabel("Revision text");
      await revision.fill("Area = length × width\nArea = 6 × 4\nArea = 25 m²");
      await expect(modal).toContainText("Needs work");
      await expect(modal).toContainText("Arithmetic");
      await revision.fill("Area = length × width\nArea = 6 × 4\nArea = 24 m²");
      await expect(modal).toContainText("Checks passed");
      await modal.getByRole("button", { name: "Save & close" }).click();
      await expect(
        task.getByRole("button", { name: "Mark as completed" }),
      ).toHaveCount(0);
      await task.getByRole("button", { name: "Continue task" }).click();
      await expect(revision).toHaveValue(/Area = 24 m²/);
      await modal.getByRole("button", { name: "Mark as completed" }).click();
      await expect(task).toContainText("Completed");
    });
    test("a self-review requires explicit confirmation and remains labelled", async ({
      page,
    }) => {
      await page.getByRole("button", { name: "Add feedback" }).click();
      const modal = page.getByRole("dialog");
      await modal.locator("[name=title]").fill("Tone");
      await modal.locator("[name=comment]").fill("Make this more empathetic.");
      await modal.locator("[name=subject]").fill("History");
      await modal.locator("[name=source]").selectOption("Tutor Notes");
      await modal.locator("[name=priority]").selectOption("High");
      await modal.locator("[name=date]").fill("2001-01-01");
      await modal.getByRole("button", { name: "Add feedback" }).click();
      await expect(page.locator(".recommendation")).toContainText("Tone");
      await page.getByRole("button", { name: "Start task" }).click();
      await modal
        .getByLabel("Original assignment")
        .fill("I think this is wrong.");
      await modal.getByRole("button", { name: "Start editing" }).click();
      await modal
        .getByLabel("Revision text")
        .fill("I understand the concern, although I think this is mistaken.");
      await expect(modal).toContainText("Review needed");
      await modal.getByRole("button", { name: "Review manually" }).click();
      await modal.getByRole("button", { name: "Confirm completion" }).click();
      await page
        .locator(".record-row")
        .filter({ hasText: "Tone" })
        .first()
        .click();
      await modal.getByRole("button", { name: "View assignment" }).click();
      await expect(modal).toContainText("Self-reviewed");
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
      await modal.getByRole("button", { name: "Start task" }).click();
      expect(await modal.locator("blockquote").textContent()).toBe(comment);
      const base =
        "Reading improves concentration.\n\nReading helps build vocabulary.";
      const one = " For example, reading fiction teaches unfamiliar words.";
      const two =
        " For instance, students expand their vocabulary by reading newspapers.";
      await modal.getByLabel("Original assignment").fill(base);
      await modal.getByRole("button", { name: "Start editing" }).click();
      await modal.getByLabel("Revision text").fill(base + one);
      await expect(modal).toContainText("1 of 2");
      await modal.getByLabel("Revision text").fill(base + one + two);
      await expect(modal).toContainText("Checks passed");
      const file = page.waitForEvent("download");
      await modal.getByRole("button", { name: "Download revision" }).click();
      expect((await file).suggestedFilename()).toBe("assignment-revision.txt");
    });
  });
}
