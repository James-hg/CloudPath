import test from "node:test";
import assert from "node:assert/strict";
import { addDays } from "date-fns";
import { bank, byId, domains } from "../ui/bank";
import { cards, queue } from "../ui/cards";
import { lessons } from "../ui/course";
import { sample } from "../ui/demo";
import { day, duration, overlaps, restore, streak } from "../ui/model";

// Every weekday at awkward hours, then month, year and clock change days.
const hours = [
  [0, 0],
  [0, 1],
  [6, 30],
  [8, 59],
  [9, 0],
  [16, 0],
  [16, 44],
  [16, 45],
  [23, 59],
];
const dates = [
  ...Array.from({ length: 7 }, (_, i) => addDays(new Date(2026, 11, 7), i)),
  new Date(2026, 11, 31),
  new Date(2027, 0, 1),
  new Date(2027, 1, 28),
  new Date(2027, 2, 1),
  new Date(2027, 2, 14),
  new Date(2027, 10, 7),
  new Date(2028, 1, 29),
];
const moments = dates.flatMap((d) =>
  hours.map(([h, m]) => +new Date(d).setHours(h, m, 0, 0)),
);
const each = (check: (s: ReturnType<typeof sample>, now: number) => void) =>
  moments.forEach((now) => check(sample(now), now));
const lessonIds = new Set(lessons.map((l) => l.id));
const cardIds = new Set(cards.map((c) => c.id));

test("the same moment gives the same sample", () => {
  each((s, now) => assert.deepEqual(sample(now), s));
});
test("every id in the sample exists", () => {
  each((s) => {
    for (const id of Object.keys(s.entries))
      assert.ok(lessonIds.has(+id), "lesson " + id);
    for (const p of s.blocks.flatMap((b) => b.parts))
      assert.ok(lessonIds.has(p.id), "lesson " + p.id);
    for (const id of Object.keys(s.answers)) assert.ok(byId.has(id), id);
    for (const id of Object.keys(s.cards)) assert.ok(cardIds.has(id), id);
  });
});
test("sessions never overlap and sit inside sensible hours", () => {
  each((s) => {
    assert.equal(new Set(s.blocks.map((b) => b.id)).size, s.blocks.length);
    for (const b of s.blocks) {
      assert.ok(!s.blocks.some((other) => overlaps(b, other)), b.id);
      assert.ok(new Date(b.start).getHours() >= 7, b.id);
      assert.ok(new Date(b.end).getHours() < 22, b.id);
      assert.ok(duration(b) >= 15 && b.logged <= duration(b), b.id);
      assert.equal(
        b.parts.reduce((n, p) => n + p.minutes, 0),
        duration(b),
      );
    }
  });
});
test("nothing is finished, answered or logged in the future", () => {
  each((s, now) => {
    for (const e of Object.values(s.entries))
      assert.ok((e.done ?? 0) <= now, "finished later");
    for (const a of Object.values(s.answers)) assert.ok(a.at <= now);
    for (const c of Object.values(s.cards)) {
      assert.ok(c.at <= now);
      assert.ok(c.first < day(now) && c.first <= day(c.at));
    }
    for (const r of s.results) assert.ok(r.at <= now);
    for (const b of s.blocks) if (b.logged) assert.ok(b.end <= now, b.id);
    for (const d of Object.keys(s.active)) assert.ok(d <= day(now), d);
  });
});
test("there is always a streak, something due and something planned", () => {
  each((s, now) => {
    assert.ok(streak(s, now) >= 6, "streak " + streak(s, now));
    assert.ok(queue(s, now).due.length > 0);
    assert.ok(Object.values(s.cards).some((c) => c.due > day(now)));
    assert.ok(s.blocks.some((b) => day(b.start) === day(now)));
    assert.ok(s.blocks.filter((b) => b.start > now).length >= 5);
  });
});
test("the sample is about halfway through the course", () => {
  each((s) => {
    const entries = Object.values(s.entries);
    const done = entries.filter((e) => e.done).length;
    assert.ok(done >= 18 && done <= 22, "finished " + done);
    const noted = entries.filter((e) => e.note).length;
    assert.ok(noted >= 6 && noted <= 8, "notes " + noted);
    assert.ok(entries.some((e) => e.star));
    assert.ok(entries.some((e) => e.note?.includes("```")));
    assert.ok(entries.some((e) => e.note?.includes("| ---")));
    assert.ok(Object.values(s.answers).some((a) => !a.ok));
    assert.ok(!s.quiz && !s.timer);
  });
});
test("quiz results match real quiz sizes and improve", () => {
  const sizes = new Map([
    ["Quick 10", 10],
    ["Mock exam", 65],
    ...domains.map((d) => [d.name, 10] as const),
  ]);
  const results = sample(moments[0]).results;
  for (const r of results) {
    assert.equal(r.total, sizes.get(r.mode), r.mode);
    assert.ok(r.right >= 0 && r.right <= r.total);
  }
  const share = (list: typeof results) =>
    list.reduce((n, r) => n + r.right / r.total, 0) / list.length;
  assert.ok(share(results.slice(-3)) > share(results.slice(0, 3)) + 0.2);
  assert.ok(bank.length > Object.keys(sample(moments[0]).answers).length);
});
test("the sample survives being saved and restored", () => {
  each((s) => {
    const text = JSON.stringify(s);
    assert.deepEqual(restore(text), JSON.parse(text));
  });
});
