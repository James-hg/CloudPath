import { useEffect, useRef, useState } from "react";
import { format } from "date-fns";
import { lessons, weeks, LESSONS } from "./course";
import { plural, restore, type Study } from "./model";
import { current, update, useStudy } from "./store";
import { Dialog, saveFile } from "./parts";
import { backend, WEB, type Backup } from "./backend";
import { Readiness } from "./Practice";
import { Goal } from "./Goal";
import { go } from "./nav";
import type { Actions } from "./Study";

export function Progress({ now, actions }: { now: number; actions: Actions }) {
  const s = useStudy();
  const done = lessons.filter((l) => s.entries[l.id]?.done).length;
  const passed = lessons.filter((l) => s.entries[l.id]?.answer === l.correct);
  const recent = lessons.filter((l) => s.entries[l.id]?.wrong);
  return (
    <div className="columns">
      <div>
        <section>
          <h2>Course progress · {Math.round((done / LESSONS) * 100)}%</h2>
          <p>
            {plural(done, "lesson")} finished ·{" "}
            {plural(passed.length, "checkpoint")} passed
          </p>
          {weeks.map((w, i) => (
            <button
              key={w}
              className="line"
              onClick={() => actions.study(i * 3 + 1)}
            >
              {i + 1}. {w}
              <small>
                {
                  lessons.filter((l) => l.week === i && s.entries[l.id]?.done)
                    .length
                }{" "}
                / 3
              </small>
            </button>
          ))}
        </section>
        <section>
          <h2>Review past mistakes</h2>
          {recent.length ? (
            recent.map((l) => (
              <button
                key={l.id}
                className="line"
                onClick={() => actions.study(l.id)}
              >
                {l.title}
                <small>
                  {s.entries[l.id].wrong} missed
                  {s.entries[l.id].answer === l.correct ? " · now correct" : ""}
                </small>
              </button>
            ))
          ) : (
            <p>Lessons with incorrect attempts will appear here.</p>
          )}
        </section>
      </div>
      <div>
        <Goal now={now} />
        <section>
          <label className="first">
            Weekly target
            <select
              value={s.goal}
              onChange={(e) => update({ goal: +e.target.value })}
            >
              {Array.from({ length: 20 }, (_, i) => (
                <option key={i} value={i + 1}>
                  {plural(i + 1, "hour")}
                </option>
              ))}
            </select>
          </label>
          <p>
            Log minutes in the calendar or with the lesson timer. A day counts
            toward your streak when you log time, practice or finish a lesson.
          </p>
        </section>
        <section>
          <h2>Exam readiness</h2>
          <Readiness />
          <button className="text" onClick={() => go("practice")}>
            Practice
          </button>
        </section>
        <Data />
      </div>
    </div>
  );
}
const count = (s: Study) =>
  [
    plural(Object.values(s.entries).filter((e) => e.done).length, "lesson") +
      " finished",
    plural(Object.values(s.entries).filter((e) => e.note).length, "note"),
    plural(s.blocks.length, "session"),
    plural(Object.keys(s.answers).length, "answered question"),
  ].join(", ");
function Data() {
  const [note, say] = useState("");
  const [list, fill] = useState<Backup[]>([]);
  const [chosen, choose] = useState<{ from: string; data: Study } | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const refresh = () =>
    backend
      .backups()
      .then(fill)
      .catch(() => fill([]));
  useEffect(() => void refresh(), []);
  const preview = (from: string, text: string) => {
    try {
      choose({ from, data: restore(text) });
      say("");
    } catch (e) {
      say(
        e instanceof SyntaxError
          ? "That file is not a CloudPath backup."
          : (e as Error).message,
      );
    }
  };
  async function replace() {
    // Keep the current state first, so a restore can itself be undone.
    try {
      await backend.backupNow();
    } catch {
      return say(
        "Nothing was changed. " +
          (WEB
            ? "This browser could not keep a copy first."
            : "The service did not reply."),
      );
    }
    update({ quiz: null, timer: null, ...chosen!.data });
    choose(null);
    say("Restored. Your previous version is in the list below.");
    void refresh();
  }
  return (
    <section>
      <h2>Your data</h2>
      <p>
        {WEB
          ? "Your work stays in this browser, along with a few earlier copies. Clearing site data removes them all, so save a file to keep one somewhere else."
          : "CloudPath keeps a copy from the start of each day you study. Save a file to keep one somewhere else."}
      </p>
      <div className="row wrap">
        <button
          className="outline"
          onClick={async () =>
            say(
              await saveFile(
                "Backup " + format(Date.now(), "yyyy-MM-dd"),
                "json",
                JSON.stringify(current(), null, 1),
              ),
            )
          }
        >
          Save backup
        </button>
        <button onClick={() => file.current?.click()}>Restore from file</button>
        <input
          ref={file}
          hidden
          type="file"
          accept=".json,application/json"
          aria-label="Backup file"
          onChange={async (e) => {
            const picked = e.target.files?.[0];
            e.target.value = "";
            if (picked) preview(picked.name, await picked.text());
          }}
        />
      </div>
      {note && <small role="status">{note}</small>}
      {list.length > 0 && (
        <details>
          <summary>Automatic copies ({list.length})</summary>
          {list.map((b) => (
            <button
              key={b.taken}
              className="line"
              onClick={() =>
                backend.backup(b.taken).then(
                  (text) => preview(b.taken, text),
                  () => say("That copy could not be opened."),
                )
              }
            >
              {b.taken}
              <small>Preview</small>
            </button>
          ))}
        </details>
      )}
      {chosen && (
        <Dialog title="Restore this copy?" close={() => choose(null)}>
          <p>
            <b>{chosen.from}</b> has {count(chosen.data)}.
          </p>
          <p>
            It replaces what you have now: {count(current())}. A copy of the
            current version is kept first.
          </p>
          <div className="row spread">
            <button onClick={() => choose(null)}>Cancel</button>
            <button className="primary" onClick={replace}>
              Restore
            </button>
          </div>
        </Dialog>
      )}
    </section>
  );
}
