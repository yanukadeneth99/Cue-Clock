// Works out which arrows to tap so a new cue lands later today in zone 1 (Berlin), so it shows on the big card at any time of day.
// The app shows a cue whose time already came today (Berlin day) as "passed", so a cue set past Berlin midnight would not get the big card.
// The same plan as addNamedCueLaterToday in tests/web/helpers.ts.
// Berlin is UTC+2 in summer time (last Sunday of March to last Sunday of October, at 01:00 UTC) and UTC+1 the rest of the year. Worked out by hand, because the script engine may not know time zones.
function lastSundayUtc(year, month) {
  var d = new Date(Date.UTC(year, month + 1, 0, 1, 0, 0));
  d.setUTCDate(d.getUTCDate() - d.getUTCDay());
  return d.getTime();
}
var nowMs = new Date().getTime();
var year = new Date(nowMs).getUTCFullYear();
var summer = nowMs >= lastSundayUtc(year, 2) && nowMs < lastSundayUtc(year, 9);
var berlin = new Date(nowMs + (summer ? 2 : 1) * 3600 * 1000);
var h = berlin.getUTCHours();
var m = berlin.getUTCMinutes();
// In the last minutes before Berlin midnight no time is left today, so the flow waits for the new day and runs this again.
output.waitForMidnight = h === 23 && m >= 54;
// A new cue starts at the next full hour. Before 22:00 one hour up gives a time later today.
// From 22:00 on, aim for 23:59 instead: one minute down from 00:00 gives 23:59.
output.hourUp = h <= 22;
output.minuteDown = h >= 22;
