const test = require("node:test");
const assert = require("node:assert/strict");
const { periodStarts } = require("../helper/report.handler");

test("day and month boundaries follow Jakarta time", () => {
  const { today, month, nextMonth } = periodStarts(new Date("2026-12-31T18:00:00Z"));
  assert.equal(today.toISOString(), "2026-12-31T17:00:00.000Z");
  assert.equal(month.toISOString(), "2026-12-31T17:00:00.000Z");
  assert.equal(nextMonth.toISOString(), "2027-01-31T17:00:00.000Z");
});
