import { format } from "date-fns";
import type { Backend, Backup, Fresh, Snapshot } from "./backend";
import { sample } from "./demo";
import { day, initial, restore } from "./model";

// The public demo keeps the workspace in the visitor's own browser.
// Saving and copies follow StudyStore.java.
const KEY = "cloudpath.workspace";
const COPIES = "cloudpath.copies";
// localStorage holds about 5 MB, so keep far fewer copies than the Mac app.
const KEEP = 5;
type Box = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type Copy = Snapshot & Backup;

// Stands in when the browser blocks storage. It lasts until the page closes.
function memory(): Box {
  const items = new Map<string, string>();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
  };
}
// Data the pages cannot show counts as damaged.
function usable(data: unknown) {
  try {
    const study = restore(JSON.stringify(data));
    return [study.answers, study.cards, study.active].every(
      (part) => part && typeof part === "object",
    );
  } catch {
    return false;
  }
}
// The same cleaning as fileName() in StudyApi.java.
export function fileName(name: string) {
  const clean = name.replace(/[^\p{L}\p{N} &-]/gu, "").trim();
  return clean.slice(0, 80) || "Notes";
}

export function browserBackend(
  storage: Box | undefined,
  clock: () => number = Date.now,
): Backend & Required<Pick<Backend, "reset">> {
  let box = storage ?? memory();
  let temporary = !storage;
  function fallBack() {
    box = memory();
    temporary = true;
  }
  try {
    box.getItem(KEY);
  } catch {
    fallBack();
  }

  // Nothing when the workspace is missing or damaged.
  function stored(): Snapshot | undefined {
    const text = box.getItem(KEY);
    try {
      const found = JSON.parse(text!);
      if (Number.isInteger(found.revision) && usable(found.data)) return found;
    } catch {
      // Damaged text is treated like no workspace.
    }
  }
  // Newest first.
  function copies(): Copy[] {
    const text = box.getItem(COPIES);
    try {
      return (JSON.parse(text!) as Copy[])
        .filter((c) => typeof c?.taken === "string" && c.data)
        .sort((a, b) => b.taken.localeCompare(a.taken));
    } catch {
      return [];
    }
  }
  // Stores as many of the newest copies as fit. False when none do.
  function keep(list: Copy[]) {
    for (; list.length; list = list.slice(0, -1))
      try {
        box.setItem(COPIES, JSON.stringify(list));
        return true;
      } catch {
        // Full. Try again without the oldest.
      }
    return false;
  }
  // One copy for each name, like StudyStore.backup.
  function copy(taken: string, from: Snapshot) {
    const list = copies();
    if (list.some((c) => c.taken === taken)) return true;
    const next = [{ ...from, taken }, ...list];
    next.sort((a, b) => b.taken.localeCompare(a.taken));
    return keep(next.slice(0, KEEP));
  }
  // The workspace matters more than old copies, so they make room for it.
  function write(next: Snapshot) {
    const text = JSON.stringify(next);
    let list = copies();
    for (;;)
      try {
        return box.setItem(KEY, text);
      } catch (e) {
        if (!list.length) throw e;
        list = list.slice(0, -1);
        box.removeItem(COPIES);
        keep(list);
      }
  }
  // A first visit stores the sample once, so its dates stay put on reload.
  // A damaged workspace comes back from the newest good copy if there is one.
  function current(): Snapshot {
    const found = stored();
    if (found) return found;
    const old = copies().find((c) => usable(c.data));
    const next = old
      ? { revision: old.revision + 1, resets: old.resets, data: old.data }
      : { revision: 1, data: sample(clock()) };
    try {
      write(next);
    } catch {
      // Some private modes can read storage but never write it.
      fallBack();
      write(next);
    }
    return next;
  }
  // Keeps other tabs out between checking the revision and writing.
  function locked<T>(task: () => T): Promise<T> {
    const locks = globalThis.navigator?.locks;
    return locks ? locks.request(KEY, task) : Promise.resolve().then(task);
  }

  return {
    get saved() {
      return temporary ? "Saved for this visit only" : "Saved in this browser";
    },
    unreachable: "Cannot open your saved work",
    read: () => locked(current),
    save: (next) =>
      locked(() => {
        if (next.data.schema !== 1) throw Error("Not a workspace.");
        const now = stored();
        // The first change each day keeps a copy of how things looked before it.
        if (now) copy(day(clock()), now);
        // A stale tab must never silently replace newer notes.
        if (now && now.revision !== next.revision) return null;
        const revision = next.revision + 1;
        write({ revision, resets: now?.resets, data: next.data });
        return revision;
      }),
    backups: async () =>
      copies().map(({ taken, revision }) => ({ taken, revision })),
    async backup(taken) {
      const found = copies().find((c) => c.taken === taken);
      if (!found) throw Error("No such copy.");
      return JSON.stringify(found.data);
    },
    backupNow: () =>
      locked(() => {
        const taken = format(clock(), "yyyy-MM-dd HH:mm:ss");
        if (!copy(taken, current())) throw Error("No room for a copy.");
      }),
    async export(name, type, text) {
      const file = "CloudPath - " + fileName(name) + "." + type;
      const kind = type === "md" ? "text/markdown" : "application/json";
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob([text], { type: kind }));
      link.download = file;
      link.click();
      // Some browsers start the download a moment after the click.
      setTimeout(() => URL.revokeObjectURL(link.href), 10000);
      return "Downloaded " + file;
    },
    watch(changed) {
      globalThis.addEventListener?.("storage", (e) => {
        if (e.key === KEY) changed();
      });
    },
    reset: (kind: Fresh) =>
      locked(() => {
        const now = stored();
        write({
          // A higher revision tells other tabs that the workspace changed.
          revision: (now?.revision ?? 0) + 1,
          resets: (now?.resets ?? 0) + 1,
          data: kind === "empty" ? initial : sample(clock()),
        });
        box.removeItem(COPIES);
      }),
  };
}

// Private modes can throw on the mere mention of localStorage.
function local() {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}
// Made on first use, so the Mac build can drop this file entirely.
let site: ReturnType<typeof browserBackend> | undefined;
export const web = () => (site ??= browserBackend(local()));
