"use strict";

const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {test} = require("node:test");
const {runInNewContext} = require("node:vm");

// Load the dashboard's classic script without a browser or a bundler.
const context = {};
runInNewContext(readFileSync(require.resolve("../dist/spikes.js"), "utf8"), context);
const {spikeEvents} = context;

function row(start, ...readings) {
  return {start: Date.parse(start), spikes: readings.length, spikeReadings: readings};
}

test("an event continues across midnight and a month boundary", () => {
  const events = spikeEvents([
    row("2026-10-31T23:00Z", [50, 401], [55, 900]),
    row("2026-11-01T00:00Z", [0, 310], [10, 500])
  ]);
  assert.equal(events.length, 2);
  assert.equal(events[0].start, Date.parse("2026-10-31T23:50Z"));
  assert.equal(events[0].minutes, 15);
  assert.equal(events[0].peak, 900);
  assert.equal(events[1].minutes, 5);
  assert.equal(events[1].peak, 500);
});

test("missing hours separate events", () => {
  const events = spikeEvents([
    row("2026-10-01T01:00Z", [55, 410]),
    row("2026-10-01T03:00Z", [0, 350])
  ]);
  assert.equal(events.length, 2);
});

test("zero spikes are distinct from an older snapshot with unknown timing", () => {
  assert.equal(spikeEvents([{start: 0, spikes: 0}]).length, 0);
  assert.equal(spikeEvents([{start: 0, spikes: 2}]), null);
  assert.equal(spikeEvents([{start: 0, spikes: 2, spikeReadings: [[5, 510]]}]), null);
});
