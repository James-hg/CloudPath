import type { Study } from "./model";
import { web } from "./browser";
import { service } from "./service";
// Everything the interface needs from the place that stores the workspace.
// The Mac app and local server use service.ts. The public demo uses browser.ts.
export type Snapshot = {
  revision: number;
  // How often the demo was reset. Edits never carry across a reset.
  resets?: number;
  data: Partial<Study>;
};
export type Fresh = "sample" | "empty";
export type Backup = { taken: string; revision: number };
export type Backend = {
  // Shown after a successful save, such as "Saved locally".
  saved: string;
  // Shown when the first read fails.
  unreachable: string;
  read(): Promise<Snapshot>;
  // The new revision, or null when someone else saved first.
  save(next: Snapshot): Promise<number | null>;
  // Newest first.
  backups(): Promise<Backup[]>;
  // The saved JSON text of one copy.
  backup(taken: string): Promise<string>;
  backupNow(): Promise<void>;
  // Writes a new file and returns the message to show.
  export(name: string, type: "md" | "json", text: string): Promise<string>;
  // Calls back when another tab saves. Not every backend can tell.
  watch?(changed: () => void): void;
  // Replaces the whole workspace. Only the demo can.
  reset?(kind: Fresh): Promise<void>;
};
// True only in the public demo, built with "npm run build:web".
// Plain Node, as in the tests, has no import.meta.env.
export const WEB = import.meta.env?.MODE === "web";
// Chosen once. The build drops whichever one it does not use.
export const backend: Backend = WEB ? web() : service;
