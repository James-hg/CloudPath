import test from "node:test";
import assert from "node:assert/strict";
import {
  initial,
  plan,
  overlaps,
  freeSlot,
  blockAt,
  logFocus,
  merge,
  restore,
  streak,
  label,
  duration,
  type Block,
  type Study,
} from "../ui/model";

function session(id: string, start: number, minutes = 60): Block {
  return {
    id,
    start: start * 60000,
    end: (start + minutes) * 60000,
    parts: [],
    logged: 0,
  };
}
const minute = (n: number) => n * 60000;

test("planning a second hour continues from the first and skips completed lessons", () => {
  const first = session("one", 60);
  first.parts = plan(initial, first, 0);
  const second = session("two", 120);
  assert.deepEqual(
    plan(
      { ...initial, blocks: [first], entries: { 3: { done: 1 } } },
      second,
      0,
    ),
    [
      { id: 2, minutes: 15 },
      { id: 4, minutes: 45 },
    ],
  );
  assert.equal(overlaps(first, second), false);
  assert.equal(overlaps(first, session("three", 119)), true);
});
test("a missed or partly studied session releases unfinished work", () => {
  const first = session("one", 60);
  first.parts = plan(initial, first, 0);
  const next = session("two", 180);
  const state = { ...initial, blocks: [first] };
  assert.deepEqual(plan(state, next, first.end), first.parts);
  first.logged = 40;
  assert.deepEqual(plan(state, next, first.end), [
    { id: 2, minutes: 35 },
    { id: 3, minutes: 25 },
  ]);
});
test("a new session starts in the first gap that fits", () => {
  const blocks = [session("b", 150), session("a", 60)];
  assert.equal(freeSlot(blocks, minute(0)), minute(0));
  assert.equal(freeSlot(blocks, minute(30)), minute(210));
  assert.equal(freeSlot(blocks, minute(30), 30), minute(30));
  assert.equal(freeSlot(blocks, minute(70), 30), minute(120));
});
test("clicking just before a session shortens the new one", () => {
  const blocks = [session("a", 60)];
  assert.equal(duration(blockAt(blocks, minute(30))), 30);
  const moved = blockAt(blocks, minute(50));
  assert.equal(moved.start, minute(120));
  assert.equal(duration(moved), 60);
});
test("timed study fills a planned session and the free time around it", () => {
  const planned = session("plan", 60, 30);
  const blocks = logFocus([planned], 7, minute(50), minute(110), 60);
  assert.equal(blocks.find((b) => b.id === "plan")!.logged, 30);
  assert.equal(
    blocks.reduce((sum, b) => sum + b.logged, 0),
    60,
  );
  for (const a of blocks)
    for (const b of blocks) assert.equal(overlaps(a, b), false);
  for (const b of blocks) assert.ok(b.logged <= duration(b));
});
test("a paused timer logs only the minutes studied", () => {
  const [only, ...rest] = logFocus([], 7, minute(0), minute(90), 25);
  assert.equal(rest.length, 0);
  assert.equal(only.logged, 25);
  assert.deepEqual(only.parts, [{ id: 7, minutes: 25 }]);
});
test("reopening a lesson keeps the streak", () => {
  const now = +new Date(2026, 11, 22, 12);
  const active = { "2026-12-22": 1, "2026-12-21": 2 };
  assert.equal(streak({ ...initial, active }, now), 2);
  assert.equal(streak(initial, now), 0);
});
test("a session without lessons still has a label", () => {
  assert.equal(label(session("empty", 0)), "Study session");
});

const study = (change: Partial<Study>): Study => ({ ...initial, ...change });
test("edits from two windows are combined", () => {
  const base = study({
    entries: { 1: { note: "start" }, 2: { read: true } },
    blocks: [session("a", 60), session("gone", 300)],
  });
  const mine = study({
    entries: { 1: { note: "start" }, 2: { read: true, practice: true } },
    blocks: [session("a", 60)],
    dark: true,
  });
  const theirs = study({
    entries: { 1: { note: "start here" }, 2: { read: true, star: true } },
    blocks: [session("a", 90), session("gone", 300), session("b", 600)],
    goal: 8,
  });
  const out = merge(base, mine, theirs);
  assert.deepEqual(out.entries, {
    1: { note: "start here" },
    2: { read: true, star: true, practice: true },
  });
  assert.deepEqual(
    out.blocks.map((b) => [b.id, b.start / 60000]),
    [
      ["a", 90],
      ["b", 600],
    ],
  );
  assert.equal(out.dark, true);
  assert.equal(out.goal, 8);
});
test("one note edited in both windows keeps both texts", () => {
  const note = (text: string) => study({ entries: { 1: { note: text } } });
  const both = merge(note("a"), note("mine"), note("theirs")).entries[1].note!;
  assert.ok(both.includes("mine") && both.includes("theirs"));
  assert.equal(
    merge(note("a"), note("a b"), note("a b c")).entries[1].note,
    "a b c",
  );
});
test("backups are checked before they replace anything", () => {
  assert.throws(() => restore("not json"));
  assert.throws(() => restore("[]"), /not a CloudPath/);
  assert.throws(() => restore('{"schema":2,"entries":{}}'), /not a CloudPath/);
  assert.throws(
    () => restore('{"schema":1,"entries":{},"blocks":[{"id":"x"}]}'),
    /damaged/,
  );
  const old = restore('{"schema":1,"entries":{"1":{"note":"hi"}},"goal":7}');
  assert.equal(old.goal, 7);
  assert.deepEqual(old.answers, {});
});
