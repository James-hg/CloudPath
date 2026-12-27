import { lessons, lesson } from "./course";
import { format, subDays, startOfHour, addHours } from "date-fns";
export type Part = { id: number; minutes: number };
export type Block = {
  id: string;
  start: number;
  end: number;
  parts: Part[];
  logged: number;
};
export type Entry = {
  read?: boolean;
  practice?: boolean;
  answer?: string;
  done?: number;
  note?: string;
  star?: boolean;
  wrong?: number;
};
// Latest outcome for a practice question. Misses are kept after it is corrected.
export type Answer = { ok: boolean; at: number; misses: number };
export type Card = { step: number; due: string; first: string; at: number };
export type Result = { at: number; mode: string; right: number; total: number };
export type Quiz = {
  mode: string;
  started: number;
  ids: string[];
  picks: Record<string, string[]>;
  checked: string[];
  flagged: string[];
  at: number;
  done?: boolean;
};
export type Timer = {
  id: number;
  began: number;
  since?: number;
  spent: number;
};
export type Study = {
  schema: number;
  entries: Record<number, Entry>;
  blocks: Block[];
  dark: boolean;
  goal: number;
  answers: Record<string, Answer>;
  cards: Record<string, Card>;
  results: Result[];
  active: Record<string, number>;
  quiz?: Quiz | null;
  timer?: Timer | null;
};
export const initial: Study = {
  schema: 1,
  entries: {},
  blocks: [],
  dark: false,
  goal: 5,
  answers: {},
  cards: {},
  results: [],
  active: {},
};
const MINUTE = 60000;
export const day = (time: number) => format(time, "yyyy-MM-dd");
export const plural = (n: number, word: string) =>
  n + " " + word + (n === 1 ? "" : "s");
export const duration = (b: Block) => Math.round((b.end - b.start) / MINUTE);
export function label(b: Block) {
  if (!b.parts.length) return "Study session";
  return (
    lesson(b.parts[0].id).title +
    (b.parts.length > 1 ? " +" + (b.parts.length - 1) : "")
  );
}
export const overlaps = (a: Block, b: Block) =>
  a.id !== b.id && a.start < b.end && a.end > b.start;

const byStart = (blocks: Block[]) =>
  [...blocks].sort((a, b) => a.start - b.start);
export const nextHour = () => +addHours(startOfHour(new Date()), 1);
// The first opening at or after a time that fits the requested minutes.
export function freeSlot(blocks: Block[], start: number, minutes = 60) {
  for (const b of byStart(blocks))
    if (b.start < start + minutes * MINUTE && b.end > start) start = b.end;
  return start;
}
export function newBlock(start: number, end: number, id?: number): Block {
  return {
    id: crypto.randomUUID(),
    start,
    end,
    logged: 0,
    parts: id ? [{ id, minutes: (end - start) / MINUTE }] : [],
  };
}
// Reserve an hour, or stop at the next session if it leaves at least 15 minutes.
export function blockAt(blocks: Block[], start: number) {
  const next = byStart(blocks).find((b) => b.start > start);
  const room = next ? next.start - start : Infinity;
  if (room >= 15 * MINUTE)
    return newBlock(start, start + Math.min(room, 60 * MINUTE));
  const slot = freeSlot(blocks, start);
  return newBlock(slot, slot + 60 * MINUTE);
}

// Distribute study time in order. Missed sessions release their unused minutes.
export function plan(s: Study, block: Block, now = Date.now()) {
  let left = duration(block);
  const used: Record<number, number> = {};
  for (const b of s.blocks) {
    if (b.id === block.id) continue;
    let reserved = b.end > now && !b.logged ? duration(b) : b.logged;
    for (const p of b.parts) {
      const amount = Math.min(p.minutes, reserved);
      used[p.id] = (used[p.id] || 0) + amount;
      reserved -= amount;
    }
  }
  const parts: Part[] = [];
  for (const l of lessons) {
    if (s.entries[l.id]?.done) continue;
    const minutes = Math.min(left, l.minutes - (used[l.id] || 0));
    if (minutes > 0) {
      parts.push({ id: l.id, minutes });
      left -= minutes;
    }
    if (left === 0) break;
  }
  // Extra time is revision once the entire course is allocated.
  if (left > 0)
    parts.push({
      id: lessons.find((l) => s.entries[l.id]?.wrong)?.id || 1,
      minutes: left,
    });
  return parts;
}

// Put timed study on the calendar. Planned sessions absorb the time they cover
// and the rest fills the gaps between them, so nothing ever overlaps.
export function logFocus(
  blocks: Block[],
  id: number,
  start: number,
  end: number,
  minutes: number,
) {
  let left = minutes;
  const inside = byStart(blocks).filter((b) => b.start < end && b.end > start);
  const logged: Record<string, number> = {};
  for (const b of inside) {
    const shared = (Math.min(b.end, end) - Math.max(b.start, start)) / MINUTE;
    const amount = Math.min(left, Math.ceil(shared), duration(b) - b.logged);
    if (amount <= 0) continue;
    logged[b.id] = b.logged + amount;
    left -= amount;
  }
  const added: Block[] = [];
  let from = start;
  for (const stop of [...inside, { start: end, end }]) {
    const room = Math.min(left, Math.floor((stop.start - from) / MINUTE));
    if (room >= 1) {
      added.push({
        ...newBlock(from, from + room * MINUTE, id),
        logged: room,
      });
      left -= room;
    }
    from = Math.max(from, stop.end);
  }
  return [
    ...blocks.map((b) => (logged[b.id] ? { ...b, logged: logged[b.id] } : b)),
    ...added,
  ];
}
export const elapsed = (t: Timer, now = Date.now()) =>
  t.spent + (t.since ? Math.max(0, now - t.since) : 0);

// Days are remembered on their own so reopening a lesson keeps the streak.
export function streak(s: Study, now: number) {
  const days = new Set([
    ...Object.keys(s.active),
    ...s.blocks.filter((b) => b.logged).map((b) => day(b.start)),
    ...Object.values(s.entries).flatMap((e) => (e.done ? [day(e.done)] : [])),
  ]);
  let d = days.has(day(now)) ? 0 : 1,
    count = 0;
  while (days.has(day(+subDays(now, d++)))) count++;
  return count;
}

const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
type Rec<T> = Record<string, T>;
// Start from their version and reapply only what changed here.
function mergeRecord<T>(
  base: Rec<T>,
  mine: Rec<T>,
  theirs: Rec<T>,
  clash: (key: string, base: T, mine: T, theirs: T) => T,
) {
  const out = { ...theirs };
  for (const key of new Set([...Object.keys(base), ...Object.keys(mine)])) {
    if (same(mine[key], base[key])) continue;
    if (mine[key] === undefined) delete out[key];
    else if (theirs[key] === undefined || same(theirs[key], base[key]))
      out[key] = mine[key];
    else out[key] = clash(key, base[key], mine[key], theirs[key]);
  }
  return out;
}
const byId = (blocks: Block[]) =>
  Object.fromEntries(blocks.map((b) => [b.id, b]));
// Combine edits from two open windows. When both changed one note, keep both.
export function merge(base: Study, mine: Study, theirs: Study): Study {
  const keep = <T>(_: string, __: T, m: T) => m;
  const top = mergeRecord(
    base as unknown as Rec<unknown>,
    mine as unknown as Rec<unknown>,
    theirs as unknown as Rec<unknown>,
    keep,
  ) as unknown as Study;
  return {
    ...top,
    entries: mergeRecord<Entry>(
      base.entries,
      mine.entries,
      theirs.entries,
      (_, b, m, t) =>
        mergeRecord<unknown>(
          (b || {}) as Rec<unknown>,
          m as Rec<unknown>,
          t as Rec<unknown>,
          (field, _, a, c) => {
            const [ours, other] = [String(a), String(c)];
            if (field !== "note" || ours.includes(other)) return a;
            return other.includes(ours) ? c : other + "\n\n---\n\n" + ours;
          },
        ) as Entry,
    ),
    blocks: Object.values(
      mergeRecord(
        byId(base.blocks),
        byId(mine.blocks),
        byId(theirs.blocks),
        keep,
      ),
    ),
    answers: mergeRecord(base.answers, mine.answers, theirs.answers, keep),
    cards: mergeRecord(base.cards, mine.cards, theirs.cards, keep),
    active: mergeRecord(base.active, mine.active, theirs.active, keep),
    results: [
      ...theirs.results,
      ...mine.results.filter((r) => !theirs.results.some((t) => same(t, r))),
    ],
  };
}
// Accept only files that look like this app's data, and fill in missing parts.
export function restore(text: string): Study {
  const data = JSON.parse(text);
  const isRecord = (v: unknown) =>
    typeof v === "object" && v !== null && !Array.isArray(v);
  if (!isRecord(data) || data.schema !== 1 || !isRecord(data.entries))
    throw Error("This is not a CloudPath backup.");
  const next = { ...initial, ...data };
  if (!Array.isArray(next.blocks) || !Array.isArray(next.results))
    throw Error("This backup is damaged.");
  for (const b of next.blocks)
    if (!b.id || !(b.end > b.start) || !Array.isArray(b.parts))
      throw Error("This backup contains a damaged session.");
  return next;
}
