import { expect, test, type Page } from "@playwright/test";

// Saves a screenshot into this test's output folder, so CI keeps it with the results.
export async function shot(page: Page, name: string) {
  // Wait for fades (like a dialog opening) to finish, so the picture is not half see-through. Endless animations, like a spinner, are ignored. If something is still moving after 3 seconds, take the picture anyway.
  await page
    .waitForFunction(
      () =>
        document
          .getAnimations()
          .every((a) => a.playState !== "running" || a.effect?.getComputedTiming().iterations === Infinity),
      undefined,
      { timeout: 3000 },
    )
    .catch(() => console.log(`shot ${name}: an animation was still running after 3s, taking the screenshot anyway`));
  await page.screenshot({ path: test.info().outputPath(`${name}.png`) });
}

// The web version of tests/maestro/flows/common/first-run.yaml: open the app fresh and close the first-run dialogs.
// Each test gets a fresh browser profile, so the app always opens as a first visit.
export async function firstRun(page: Page, shotName: string) {
  await page.goto("/");
  // The web build skips the Android setup sheet and asks the analytics question first.
  await page.getByTestId("consent-decline").click({ timeout: 30_000 });
  // Declining asks once more, so confirm.
  await page.getByTestId("optout-confirm").click();
  await expect(page.getByTestId("add-cue-button")).toBeVisible({ timeout: 30_000 });
  await shot(page, shotName);
}

// The web version of tests/maestro/flows/common/add-named-cue.yaml: add a cue one hour after the default time.
export async function addNamedCue(page: Page, name: string) {
  await page.getByTestId("add-cue-button").click();
  await page.getByTestId("target-time-hour-up").click();
  await page.getByTestId("cue-name-input").fill(name);
  await page.getByTestId("cue-save").click();
  await expect(page.getByText(name, { exact: true })).toBeVisible();
}

// Like addNamedCue, but the cue always lands later today in zone 1 (Berlin), so it shows on the big card at any time of day.
// The app shows a cue whose time already came today (Berlin day) as "passed", so a cue set past Berlin midnight would not get the big card.
// The same plan as tests/maestro/flows/common/plan-later-today-cue.js.
export async function addNamedCueLaterToday(page: Page, name: string) {
  // Read the time the app sees (the page clock), not the test runner's clock.
  const berlinNow = () =>
    page.evaluate(() => {
      const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
      const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
      return { h: get("hour"), m: get("minute"), s: get("second") };
    });
  let now = await berlinNow();
  // In the last minutes before Berlin midnight no time is left today, so wait for the new day.
  if (now.h === 23 && now.m >= 54) {
    const waitMs = ((59 - now.m) * 60 + (60 - now.s) + 5) * 1000;
    test.setTimeout(test.info().timeout + waitMs);
    await page.waitForTimeout(waitMs);
    now = await berlinNow();
  }
  await page.getByTestId("add-cue-button").click();
  // A new cue starts at the next full hour. Before 22:00 one hour up gives a time later today.
  // From 22:00 on, aim for 23:59 instead: one minute down from 00:00 gives 23:59.
  if (now.h <= 22) await page.getByTestId("target-time-hour-up").click();
  if (now.h >= 22) await page.getByTestId("target-time-minute-down").click();
  await page.getByTestId("cue-name-input").fill(name);
  await page.getByTestId("cue-save").click();
  await expect(page.getByText(name, { exact: true })).toBeVisible();
}
