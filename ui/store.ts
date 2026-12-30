import { useSyncExternalStore } from "react";
import { initial, merge, day, type Study, type Entry } from "./model";
import { backend, type Fresh } from "./backend";
let state = initial,
  // The last version the backend and this window agreed on.
  base = initial,
  revision = -1,
  saving = false,
  dirty = false,
  // How many times the demo's workspace has been reset. Always 0 elsewhere.
  resets = 0;
let status = "Opening workspace…";
const listeners = new Set<() => void>();
function refresh() {
  listeners.forEach((fn) => fn());
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
export function useStudy() {
  return useSyncExternalStore(subscribe, () => state);
}
export function useStatus() {
  return useSyncExternalStore(subscribe, () => status);
}
export function useResets() {
  return useSyncExternalStore(subscribe, () => resets);
}
export const loaded = () => revision >= 0;
export const current = () => state;
export function update(change: Partial<Study>) {
  state = { ...state, ...change };
  dirty = true;
  refresh();
  void flush();
}
export function edit(id: number, patch: Entry) {
  update({
    entries: { ...state.entries, [id]: { ...state.entries[id], ...patch } },
  });
}
// Record that something was studied today, for the streak.
export function studied(change: Partial<Study> = {}) {
  const today = day(Date.now());
  update({
    ...change,
    active: { ...state.active, [today]: (state.active[today] || 0) + 1 },
  });
}
async function fetchLatest() {
  const next = await backend.read();
  return {
    revision: next.revision,
    resets: next.resets ?? 0,
    data: { ...initial, ...next.data } as Study,
  };
}
// Take the stored version as it is, dropping anything not yet saved.
function adopt(next: Awaited<ReturnType<typeof fetchLatest>>) {
  revision = next.revision;
  resets = next.resets;
  state = base = next.data;
  dirty = false;
  status = backend.saved;
  refresh();
}
// Only send one edit at a time, keeping the latest typing queued.
export async function flush() {
  if (saving || !dirty) return;
  saving = true;
  status = "Saving…";
  refresh();
  try {
    while (dirty) {
      dirty = false;
      const sent = state,
        began = resets;
      const saved = await backend.save({ revision, data: sent });
      const latest = saved === null ? await fetchLatest() : null;
      // This window reset meanwhile, so the result is about the old workspace.
      if (resets !== began) continue;
      if (!latest) {
        revision = saved!;
        base = sent;
      } else if (latest.resets > resets) {
        // Another window reset. Our edits belonged to what it replaced.
        adopt(latest);
      } else {
        // Another window saved first. Add our edits to its version and retry.
        state = merge(base, state, latest.data);
        base = latest.data;
        revision = latest.revision;
        dirty = true;
        refresh();
      }
    }
    status = backend.saved;
  } catch {
    dirty = true;
    status = "Save failed · retrying";
  } finally {
    saving = false;
    refresh();
  }
}
export async function load() {
  if (saving) return;
  if (dirty) return flush();
  try {
    const next = await fetchLatest();
    if (!dirty && !saving && next.revision > revision) adopt(next);
  } catch {
    if (!loaded()) {
      status = backend.unreachable + " · retry";
      refresh();
    }
  }
}
// Read back like any other version, so it becomes the merge base too.
export async function reset(kind: Fresh) {
  await backend.reset!(kind);
  adopt(await fetchLatest());
}
window.addEventListener("focus", load);
window.addEventListener("beforeunload", (e) => {
  if (dirty || saving) e.preventDefault();
});
backend.watch?.(load);
setInterval(load, 10000);
void load();
