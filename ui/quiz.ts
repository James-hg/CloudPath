import { bank, byId, domains, type Question } from "./bank";
import type { Quiz, Study } from "./model";

export const EXAM = { questions: 65, minutes: 90 };
// A small repeatable random source, so a resumed quiz keeps its order.
export function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle<T>(items: T[], next: () => number) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
const seedOf = (text: string) =>
  [...text].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) | 0, 7);
export const options = (q: Question, started: number) =>
  shuffle([...q.right, ...q.wrong], random(started + seedOf(q.id)));

// Split a total by domain weight, giving leftovers to the largest remainders.
export function split(total: number) {
  const exact = domains.map((d) => (d.weight / 100) * total);
  const counts = exact.map(Math.floor);
  const order = exact
    .map((n, i) => [n - counts[i], i])
    .sort((a, b) => b[0] - a[0]);
  for (let i = 0; counts.reduce((a, b) => a + b) < total; i++)
    counts[order[i][1]]++;
  return counts;
}
export const missed = (s: Study) =>
  bank.filter((q) => s.answers[q.id] && !s.answers[q.id].ok);

// Prefer mistakes, then unseen questions, then the ones answered longest ago.
function priority(s: Study, items: Question[], next: () => number) {
  const rank = (q: Question) => {
    const a = s.answers[q.id];
    return !a ? 1 : a.ok ? 2 + a.at / 1e14 : 0;
  };
  return shuffle(items, next).sort((a, b) => rank(a) - rank(b));
}
export type Mode =
  | { kind: "quick" }
  | { kind: "missed" }
  | { kind: "exam" }
  | { kind: "domain"; domain: number }
  | { kind: "lesson"; lesson: number };
export function build(s: Study, mode: Mode, now = Date.now()): Quiz {
  const next = random(now);
  const by = (n: number) => bank.filter((q) => q.domain === n);
  let items: Question[], name: string;
  if (mode.kind === "exam") {
    name = "Mock exam";
    items = shuffle(
      split(EXAM.questions).flatMap((n, i) => shuffle(by(i), next).slice(0, n)),
      next,
    );
  } else if (mode.kind === "missed") {
    name = "Mistakes";
    items = shuffle(missed(s), next).slice(0, 20);
  } else if (mode.kind === "domain") {
    name = domains[mode.domain].name;
    items = priority(s, by(mode.domain), next).slice(0, 10);
  } else if (mode.kind === "lesson") {
    name = "Lesson " + mode.lesson;
    items = shuffle(
      bank.filter((q) => q.lesson === mode.lesson),
      next,
    );
  } else {
    name = "Quick 10";
    items = shuffle(
      split(10).flatMap((n, i) => priority(s, by(i), next).slice(0, n)),
      next,
    );
  }
  return {
    mode: name,
    started: now,
    ids: items.map((q) => q.id),
    picks: {},
    checked: [],
    flagged: [],
    at: 0,
  };
}
export const isExam = (quiz: Quiz) => quiz.mode === "Mock exam";
export function isRight(q: Question, picks: string[] = []) {
  return (
    picks.length === q.right.length && q.right.every((r) => picks.includes(r))
  );
}
// Choosing past the limit replaces the oldest choice.
export function choose(q: Question, picks: string[] = [], option: string) {
  if (picks.includes(option)) return picks.filter((p) => p !== option);
  return [...picks, option].slice(-q.right.length);
}
export function record(s: Study, ids: string[], quiz: Quiz, now: number) {
  const answers = { ...s.answers };
  for (const id of ids) {
    const ok = isRight(byId.get(id)!, quiz.picks[id]);
    answers[id] = {
      ok,
      at: now,
      misses: (answers[id]?.misses || 0) + Number(!ok),
    };
  }
  return answers;
}
export const known = (quiz: Quiz) => quiz.ids.filter((id) => byId.has(id));
export function score(quiz: Quiz) {
  const ids = known(quiz);
  return {
    right: ids.filter((id) => isRight(byId.get(id)!, quiz.picks[id])).length,
    total: ids.length,
  };
}
// The share of each domain's questions whose latest answer was right.
export function mastery(s: Study) {
  return domains.map((d, i) => {
    const all = bank.filter((q) => q.domain === i);
    const seen = all.filter((q) => s.answers[q.id]);
    const right = seen.filter((q) => s.answers[q.id].ok).length;
    return { ...d, total: all.length, seen: seen.length, right };
  });
}
export const readiness = (s: Study) =>
  Math.round(
    mastery(s).reduce((sum, d) => sum + (d.weight * d.right) / d.total, 0),
  );
