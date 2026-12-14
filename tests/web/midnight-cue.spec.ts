import { expect, test } from "@playwright/test";
import { firstRun, shot } from "./helpers";

// A cue is a daily time with no date. A cue for 00:30 added at 22:30 means 00:30 tonight, so it must not show as passed straight away. Web only: a phone's clock cannot be set from Maestro, so there is no Maestro flow for this.
test("a cue added late in the evening for just after midnight is not shown as passed", async ({ page }) => {
  // Start the browser clock at 22:30 Berlin time (21:30 UTC in winter). Zone 1 is Berlin by default. Time keeps moving normally from here.
  await page.clock.install({ time: new Date("2026-01-15T21:30:00Z") });
  await firstRun(page, "midnight-cue-01-first-run");

  await page.getByTestId("add-cue-button").click();
  // A new cue starts at the next full hour, 23:00. One hour up gives 00:00, then 30 minutes up gives 00:30.
  await page.getByTestId("target-time-hour-up").click();
  for (let i = 0; i < 30; i++) await page.getByTestId("target-time-minute-up").click();
  await page.getByTestId("cue-name-input").fill("Midnight Cue");
  await shot(page, "midnight-cue-02-modal-open");
  await page.getByTestId("cue-save").click();

  // The cue stays a full card with its delete button, counting down to 00:30 tonight. It is not a "PASSED" strip.
  await expect(page.getByText("Midnight Cue", { exact: true })).toBeVisible();
  await expect(page.getByTestId("cue-delete")).toBeVisible();
  await expect(page.getByText("PASSED", { exact: true })).toHaveCount(0);
  await shot(page, "midnight-cue-03-counting");
});

// Renaming a passed cue keeps it passed. Moving its time to earlier than now means tomorrow, so it counts down again, also after a reload.
test("editing a passed cue to an earlier time counts down again, renaming keeps it passed", async ({ page }) => {
  // Start at 21:30 Berlin time (20:30 UTC in winter).
  await page.clock.install({ time: new Date("2026-01-15T20:30:00Z") });
  await firstRun(page, "midnight-edit-01-first-run");

  // A new cue starts at the next full hour, 22:00, so no arrows are needed.
  await page.getByTestId("add-cue-button").click();
  await page.getByTestId("cue-name-input").fill("Evening Cue");
  await page.getByTestId("cue-save").click();
  await expect(page.getByText("Evening Cue", { exact: true })).toBeVisible();

  // Jump just past 22:00. The cue becomes a "PASSED" strip.
  await page.clock.fastForward("31:00");
  await expect(page.getByText("PASSED", { exact: true })).toBeVisible();
  await expect(page.getByTestId("cue-delete")).toHaveCount(0);
  await shot(page, "midnight-edit-02-passed");

  // Open the strip and change only the name. The time did not change, so it stays passed.
  await page.getByText("Evening Cue", { exact: true }).click();
  await expect(page.getByText("Edit cue", { exact: true })).toBeVisible();
  await page.getByTestId("cue-name-input").fill("Renamed Evening Cue");
  await page.getByTestId("cue-save").click();
  await expect(page.getByText("Renamed Evening Cue", { exact: true })).toBeVisible();
  await expect(page.getByText("PASSED", { exact: true })).toBeVisible();
  await expect(page.getByTestId("cue-delete")).toHaveCount(0);
  await shot(page, "midnight-edit-03-renamed");

  // Open it again and move only the time back 15 minutes, to 21:45. That is earlier than now, so it means 21:45 tomorrow.
  await page.getByText("Renamed Evening Cue", { exact: true }).click();
  await expect(page.getByText("Edit cue", { exact: true })).toBeVisible();
  for (let i = 0; i < 15; i++) await page.getByTestId("target-time-minute-down").click();
  await page.getByTestId("cue-save").click();
  await expect(page.getByTestId("cue-delete")).toBeVisible();
  await expect(page.getByText("PASSED", { exact: true })).toHaveCount(0);
  await shot(page, "midnight-edit-04-counting");

  // After a reload the cue is still a full card, so the saved "time set" moment was kept.
  await page.reload();
  await expect(page.getByText("Renamed Evening Cue", { exact: true })).toBeVisible({ timeout: 30_000 });
  // Make sure the browser clock is still after 21:45 Berlin, so this check means something.
  expect(await page.evaluate(() => Date.now())).toBeGreaterThan(Date.parse("2026-01-15T20:45:00Z"));
  await expect(page.getByTestId("cue-delete")).toBeVisible();
  await expect(page.getByText("PASSED", { exact: true })).toHaveCount(0);
  await shot(page, "midnight-edit-05-after-reload");
});
