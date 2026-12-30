import test from "node:test";
import assert from "node:assert/strict";
import { browserBackend, fileName } from "../ui/browser";
import { initial, restore, type Study } from "../ui/model";

const KEY = "cloudpath.workspace",
  COPIES = "cloudpath.copies";
// A stand-in for localStorage that can fill up.
function fake() {
  const items = new Map<string, string>();
  const box = {
    items,
    limit: Infinity,
    getItem: (key: string) => items.get(key) ?? null,
    setItem(key: string, value: string) {
      let used = value.length;
      for (const [other, text] of items) if (other !== key) used += text.length;
      if (used > box.limit) throw new DOMException("", "QuotaExceededError");
      items.set(key, value);
    },
    removeItem: (key: string) => void items.delete(key),
  };
  return box;
}
// Local time, so the copy names do not depend on the time zone.
const START = +new Date(2026, 2, 9, 9, 5, 7);
function setup(box = fake()) {
  const time = { now: START };
  const backend = browserBackend(box, () => time.now);
  return { box, time, backend };
}
const note = (text: string): Study => ({
  ...initial,
  entries: { 1: { note: text } },
});
const noteOf = (data: Partial<Study>) => data.entries?.[1]?.note;

test("a first visit stores the sample once", async () => {
  const { box, backend } = setup();
  const first = await backend.read();
  assert.equal(first.revision, 1);
  restore(JSON.stringify(first.data));
  const text = box.items.get(KEY);
  const later = browserBackend(box, () => START + 40 * 86400000);
  assert.deepEqual(await later.read(), JSON.parse(text!));
  assert.equal(box.items.get(KEY), text);
  assert.equal(backend.saved, "Saved in this browser");
});

test("saving checks the revision", async () => {
  const { box, backend } = setup();
  await backend.read();
  assert.equal(await backend.save({ revision: 1, data: note("first") }), 2);
  const other = setup(box).backend;
  assert.equal(noteOf((await other.read()).data), "first");
  assert.equal(await other.save({ revision: 1, data: note("stale") }), null);
  assert.equal(noteOf((await backend.read()).data), "first");
  await assert.rejects(backend.save({ revision: 2, data: {} }));
});

test("the first change each day keeps a copy of what was there", async () => {
  const { time, backend } = setup();
  await backend.read();
  await backend.save({ revision: 1, data: note("monday") });
  await backend.save({ revision: 2, data: note("monday again") });
  assert.deepEqual(await backend.backups(), [
    { taken: "2026-03-09", revision: 1 },
  ]);
  time.now += 86400000;
  await backend.save({ revision: 3, data: note("tuesday") });
  await backend.backupNow();
  await backend.backupNow();
  assert.deepEqual(await backend.backups(), [
    { taken: "2026-03-10 09:05:07", revision: 4 },
    { taken: "2026-03-10", revision: 3 },
    { taken: "2026-03-09", revision: 1 },
  ]);
  const copy = restore(await backend.backup("2026-03-10"));
  assert.equal(noteOf(copy), "monday again");
  await assert.rejects(backend.backup("2020-01-01"));
});

test("only the newest five copies stay", async () => {
  const { time, backend } = setup();
  for (let i = 0; i < 9; i++, time.now += 1000) await backend.backupNow();
  const taken = (await backend.backups()).map((b) => b.taken);
  assert.equal(taken.length, 5);
  assert.equal(taken[0], "2026-03-09 09:05:15");
  assert.equal(taken[4], "2026-03-09 09:05:11");
});

test("old copies make room when storage fills up", async () => {
  const { box, time, backend } = setup();
  await backend.read();
  await backend.save({ revision: 1, data: note("x".repeat(1000)) });
  for (let i = 0; i < 4; i++, time.now += 1000) await backend.backupNow();
  const used = [...box.items.values()].join("").length;
  box.limit = used;
  assert.equal(
    await backend.save({ revision: 2, data: note("y".repeat(3000)) }),
    3,
  );
  assert.equal(noteOf((await backend.read()).data), "y".repeat(3000));
  const left = (await backend.backups()).length;
  assert.ok(left > 0 && left < 5, String(left));
  // Too big even with every copy gone: the save fails and nothing is lost.
  await assert.rejects(
    backend.save({ revision: 3, data: note("z".repeat(used)) }),
  );
  assert.equal(noteOf((await backend.read()).data), "y".repeat(3000));
  assert.deepEqual(await backend.backups(), []);
  // A copy that cannot be kept is reported, so a restore does not go ahead.
  box.limit = box.items.get(KEY)!.length;
  await assert.rejects(backend.backupNow());
});

test("damaged data never stops the page from opening", async () => {
  const broken = [
    "{oops",
    "null",
    "[]",
    '{"revision":3}',
    '{"revision":3,"data":{"schema":1,"entries":{},"blocks":"no"}}',
    '{"revision":3,"data":{"schema":1,"entries":{},"cards":null}}',
  ];
  for (const text of broken) {
    const { box, backend } = setup();
    box.items.set(KEY, text);
    box.items.set(COPIES, text);
    const next = await backend.read();
    assert.equal(next.revision, 1, text);
    restore(JSON.stringify(next.data));
    assert.deepEqual(await backend.backups(), [], text);
  }
});

test("a damaged workspace comes back from the newest copy", async () => {
  const { box, backend } = setup();
  await backend.read();
  await backend.save({ revision: 1, data: note("kept") });
  await backend.backupNow();
  box.items.set(KEY, "{oops");
  const next = await backend.read();
  assert.equal(noteOf(next.data), "kept");
  assert.equal(next.revision, 3);
});

test("blocked storage still works for one visit", async () => {
  const fail = () => {
    throw new DOMException("", "SecurityError");
  };
  const blocked = { getItem: fail, setItem: fail, removeItem: fail };
  const readOnly = { ...blocked, getItem: () => null };
  for (const box of [undefined, blocked, readOnly]) {
    const backend = browserBackend(box);
    const { revision } = await backend.read();
    assert.equal(
      await backend.save({ revision, data: note("here") }),
      revision + 1,
    );
    assert.equal(noteOf((await backend.read()).data), "here");
    assert.equal(backend.saved, "Saved for this visit only");
  }
});

test("reset replaces the workspace and drops the copies", async () => {
  const { box, backend } = setup();
  await backend.read();
  await backend.save({ revision: 1, data: note("mine") });
  await backend.reset("empty");
  const empty = await setup(box).backend.read();
  assert.equal(empty.revision, 3);
  assert.equal(empty.resets, 1);
  assert.deepEqual(empty.data, initial);
  assert.deepEqual(await backend.backups(), []);
  assert.equal(await backend.save({ revision: 2, data: note("old") }), null);
  await backend.reset("sample");
  assert.equal((await backend.read()).revision, 4);
  // Later saves keep the count, so a tab that was away still sees the reset.
  await backend.save({ revision: 4, data: note("after") });
  assert.equal((await backend.read()).resets, 2);
});

test("reset works when storage is blocked", async () => {
  const backend = browserBackend(undefined);
  const { revision } = await backend.read();
  await backend.save({ revision, data: note("mine") });
  await backend.reset("empty");
  assert.deepEqual((await backend.read()).data, initial);
  await backend.reset("sample");
  const fresh = await backend.read();
  assert.ok(Object.keys(fresh.data.entries!).length >= 20);
  assert.notEqual(noteOf(fresh.data), "mine");
});

test("exports download a file with a safe name", async (t) => {
  assert.equal(fileName("VPC: subnets & routes?"), "VPC subnets & routes");
  assert.equal(fileName("  Étude n°2 – S3/IAM  "), "Étude n2  S3IAM");
  assert.equal(fileName("../.."), "Notes");
  assert.equal(fileName("a".repeat(100)), "a".repeat(80));
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const link = { href: "", download: "", click: t.mock.fn() };
  Object.assign(globalThis, { document: { createElement: () => link } });
  t.after(() => Reflect.deleteProperty(globalThis, "document"));
  const message = await setup().backend.export("Notes?", "md", "# Hi");
  assert.equal(message, "Downloaded CloudPath - Notes.md");
  assert.equal(link.download, "CloudPath - Notes.md");
  assert.match(link.href, /^blob:/);
  assert.equal(link.click.mock.callCount(), 1);
});
