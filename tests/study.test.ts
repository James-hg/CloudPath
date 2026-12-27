import test from "node:test";
import assert from "node:assert/strict";
import { bank, domains, reasons } from "../ui/bank";
import { services, mixups, renamed } from "../ui/services";
import { cards, grade, queue, wait, NEW_PER_DAY } from "../ui/cards";
import { lessons, weeks } from "../ui/course";
import { material } from "../ui/materials";
import { initial, type Study } from "../ui/model";
import {
  build,
  choose,
  isRight,
  mastery,
  missed,
  options,
  readiness,
  record,
  score,
  split,
  EXAM,
} from "../ui/quiz";

const unique = (items: unknown[]) => new Set(items).size === items.length;
test("the question bank is well formed", () => {
  assert.ok(unique(bank.map((q) => q.id)));
  assert.ok(unique(bank.map((q) => q.question)));
  for (const q of bank) {
    const all = [...q.right, ...q.wrong];
    assert.ok(unique(all), q.id + " repeats an option");
    assert.equal(all.length, q.right.length === 1 ? 4 : 5, q.id);
    assert.ok(q.why.length > 20, q.id);
    assert.ok(q.lesson >= 0 && q.lesson <= lessons.length, q.id);
    assert.equal(q.right.length > 1, /\bTWO\b/.test(q.question), q.id);
  }
});
test("longest options do not give the answers away", () => {
  const single = bank.filter((q) => q.right.length === 1);
  const longest = single.filter((q) =>
    q.wrong.every((w) => w.length < q.right[0].length),
  );
  assert.ok(longest.length / single.length < 0.4);
});
test("lessons, services and cards are complete", () => {
  assert.equal(
    domains.reduce((n, d) => n + d.weight, 0),
    100,
  );
  assert.equal(reasons.length, lessons.length);
  for (const l of lessons) {
    assert.equal(l.choices.length, 3);
    assert.ok(l.choices.includes(l.correct));
    assert.ok(material(l.id).url.startsWith("https://www.youtube.com/"));
  }
  assert.ok(unique(services.map((s) => s.name)));
  assert.ok(unique(mixups.map((m) => m[0])));
  for (const name of Object.keys(renamed))
    assert.ok(
      services.some((s) => s.name === name),
      name,
    );
  assert.ok(unique(cards.map((c) => c.id)));
  assert.ok(unique(cards.map((c) => c.front)));
});
test("the mock exam follows the published weighting", () => {
  assert.deepEqual(split(65), [16, 19, 22, 8]);
  assert.equal(
    split(10).reduce((a, b) => a + b),
    10,
  );
  const quiz = build(initial, { kind: "exam" }, 5);
  assert.equal(quiz.ids.length, EXAM.questions);
  assert.ok(unique(quiz.ids));
  const counts = domains.map(
    (_, i) =>
      quiz.ids.filter((id) => bank.find((q) => q.id === id)!.domain === i)
        .length,
  );
  assert.deepEqual(counts, [16, 19, 22, 8]);
  assert.notDeepEqual(build(initial, { kind: "exam" }, 6).ids, quiz.ids);
});
test("options keep their order when a quiz is resumed", () => {
  const q = bank[0];
  assert.deepEqual(options(q, 42), options(q, 42));
  const places = Array.from({ length: 8000 }, (_, i) =>
    options(q, i * 7919).indexOf(q.right[0]),
  );
  for (const place of [0, 1, 2, 3]) {
    const share = places.filter((p) => p === place).length / places.length;
    assert.ok(share > 0.22 && share < 0.28, place + ": " + share);
  }
});
test("answers are scored, recorded and retried", () => {
  const two = bank.find((q) => q.right.length === 2)!;
  let picks = choose(two, [], two.wrong[0]);
  assert.equal(isRight(two, [two.right[0]]), false);
  picks = choose(two, picks, two.right[0]);
  picks = choose(two, picks, two.right[1]);
  assert.deepEqual(picks, two.right);
  assert.ok(isRight(two, picks));
  assert.deepEqual(choose(two, picks, two.right[0]), [two.right[1]]);

  const quiz = build(initial, { kind: "quick" }, 1);
  assert.equal(quiz.ids.length, 10);
  const first = bank.find((q) => q.id === quiz.ids[0])!;
  quiz.picks[first.id] = first.right;
  assert.deepEqual(score(quiz), { right: 1, total: 10 });
  const s: Study = {
    ...initial,
    answers: record(initial, quiz.ids, quiz, 99),
  };
  assert.equal(missed(s).length, 9);
  assert.equal(s.answers[quiz.ids[1]].misses, 1);
  assert.equal(build(s, { kind: "missed" }, 2).ids.length, 9);
  // Mistakes come back first in the next quick quiz.
  const again = build(s, { kind: "quick" }, 3).ids;
  assert.ok(again.filter((id) => quiz.ids.includes(id)).length >= 8);
  assert.equal(
    mastery(s).reduce((n, d) => n + d.seen, 0),
    10,
  );
});
test("readiness reaches 100 only when every question is right", () => {
  assert.equal(readiness(initial), 0);
  const answers = Object.fromEntries(
    bank.map((q) => [q.id, { ok: true, at: 1, misses: 0 }]),
  );
  assert.equal(readiness({ ...initial, answers }), 100);
});
test("flashcards return after longer gaps and restart when forgotten", () => {
  const now = +new Date(2026, 11, 22, 23, 30);
  const one = grade(undefined, "good", now);
  assert.deepEqual(one, {
    step: 1,
    due: "2026-12-23",
    first: "2026-12-22",
    at: now,
  });
  const two = grade(one, "good", now);
  assert.equal(two.due, "2026-12-25");
  assert.equal(grade(two, "again", now).due, "2026-12-22");
  assert.equal(wait(two, "easy"), 16);
  let last = two;
  for (let i = 0; i < 9; i++) last = grade(last, "easy", now);
  assert.equal(last.step, 6);
});
test("new flashcards are limited each day", () => {
  const now = +new Date(2026, 11, 22, 12);
  const start = queue(initial, now);
  assert.equal(start.due.length, 0);
  assert.equal(start.fresh.length, NEW_PER_DAY);
  const seen = Object.fromEntries(
    start.fresh.slice(0, 4).map((c) => [c.id, grade(undefined, "good", now)]),
  );
  const s = { ...initial, cards: seen };
  assert.equal(queue(s, now).fresh.length, NEW_PER_DAY - 4);
  assert.equal(queue(s, now + 864e5).due.length, 4);
  assert.equal(queue(s, now + 864e5).fresh.length, NEW_PER_DAY);
});
test("every week has three lessons and every exam topic has questions", () => {
  weeks.forEach((name, week) =>
    assert.equal(lessons.filter((l) => l.week === week).length, 3, name),
  );
  // Weeks 8 to 10 build the project, so they have no exam questions.
  for (const l of lessons.filter((l) => l.week < 7 || l.week > 9))
    assert.ok(
      bank.some((q) => q.lesson === l.id),
      l.title,
    );
  // Every lesson in the added weeks points to a chapter in both editions.
  for (const l of lessons.filter((l) => l.week > 9))
    assert.ok(material(l.id).newer, l.title);
});
