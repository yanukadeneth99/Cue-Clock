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
