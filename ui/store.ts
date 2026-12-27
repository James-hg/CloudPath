import { useSyncExternalStore } from "react";
import { initial, merge, day, type Study, type Entry } from "./model";
let state = initial,
  // The last version the service and this window agreed on.
  base = initial,
  revision = -1,
  saving = false,
  dirty = false;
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
  const res = await fetch("/api/study");
  if (!res.ok) throw Error();
  const next = await res.json();
  return {
    revision: next.revision as number,
    data: { ...initial, ...next.data } as Study,
  };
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
      const sent = state;
      const res = await fetch("/api/study", {
        method: "PUT",
        headers: { "Content-Type": "application/json", "X-CloudPath": "1" },
        body: JSON.stringify({ revision, data: sent }),
      });
      if (res.status === 409) {
        // Another window saved first. Add our edits to its version and retry.
        const latest = await fetchLatest();
        state = merge(base, state, latest.data);
        base = latest.data;
        revision = latest.revision;
        dirty = true;
        refresh();
        continue;
      }
      if (!res.ok) throw Error();
      revision = (await res.json()).revision;
      base = sent;
    }
    status = "Saved locally";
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
    if (!dirty && !saving && next.revision > revision) {
      revision = next.revision;
      state = base = next.data;
      status = "Saved locally";
      refresh();
    }
  } catch {
    if (!loaded()) {
      status = "Cannot reach local service · retry";
      refresh();
    }
  }
}
window.addEventListener("focus", load);
window.addEventListener("beforeunload", (e) => {
  if (dirty || saving) e.preventDefault();
});
setInterval(load, 10000);
void load();
