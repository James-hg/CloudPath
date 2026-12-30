import type { Backend } from "./backend";

// The Mac app and local server: every call goes to the Java service (StudyApi.java).
export const service: Backend = {
  saved: "Saved locally",
  unreachable: "Cannot reach local service",
  async read() {
    const res = await fetch("/api/study");
    if (!res.ok) throw Error();
    return res.json();
  },
  async save(next) {
    const res = await fetch("/api/study", {
      method: "PUT",
      headers: { "Content-Type": "application/json", "X-CloudPath": "1" },
      body: JSON.stringify(next),
    });
    // Another window saved first.
    if (res.status === 409) return null;
    if (!res.ok) throw Error();
    return (await res.json()).revision;
  },
  async backups() {
    const res = await fetch("/api/backups");
    return res.ok ? res.json() : [];
  },
  async backup(taken) {
    const res = await fetch("/api/backups/" + encodeURIComponent(taken));
    if (!res.ok) throw Error();
    return res.text();
  },
  async backupNow() {
    const res = await fetch("/api/backups", {
      method: "POST",
      headers: { "X-CloudPath": "1" },
    });
    if (!res.ok) throw Error();
  },
  // The service writes a new file in Downloads and replies with its path.
  async export(name, type, text) {
    const res = await fetch(
      "/api/export?" + new URLSearchParams({ name, type }),
      {
        method: "POST",
        headers: { "X-CloudPath": "1", "Content-Type": "text/plain" },
        body: text,
      },
    );
    if (!res.ok) throw Error();
    return "Saved to " + (await res.text());
  },
};
