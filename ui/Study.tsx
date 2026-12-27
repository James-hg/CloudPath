import { material } from "./materials";
export { Roadmap } from "./Journey";
import { useState } from "react";
import Markdown from "react-markdown";
import gfm from "remark-gfm";
import hljs from "highlight.js/lib/common";
import "highlight.js/styles/github-dark.css";
import {
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  Star,
  Download,
  CalendarPlus,
  NotebookPen,
  Clock3,
  GraduationCap,
  Play,
} from "lucide-react";
import { lessons, weeks, lesson, LESSONS } from "./course";
import { bank, reasons } from "./bank";
import { current, edit, studied, useStudy } from "./store";
import { freeSlot, newBlock, nextHour, plural, type Block } from "./model";
import { startQuiz } from "./Practice";
import { startTimer } from "./Timer";
import { Ext, saveFile } from "./parts";
import { go } from "./nav";
export type Actions = {
  study: (id: number) => void;
  notes: (id: number) => void;
  open: (b: Block) => void;
};
export function LessonPage({ id, actions }: { id: number; actions: Actions }) {
  const s = useStudy(),
    l = lesson(id),
    e = s.entries[id] || {};
  const m = material(id);
  const passed = e.answer === l.correct;
  const complete = !!(passed && e.read && e.practice);
  const related = bank.filter((q) => q.lesson === id).length;
  function finish() {
    if (e.done) return edit(id, { done: undefined });
    studied({
      entries: {
        ...current().entries,
        [id]: { ...current().entries[id], done: Date.now() },
      },
    });
  }
  return (
    <>
      <div className="row spread wrap">
        <button onClick={() => go("roadmap")}>
          <ArrowLeft /> Roadmap
        </button>
        <div className="row">
          <button disabled={!!s.timer} onClick={() => startTimer(id)}>
            <Play /> {s.timer ? "Timer running" : "Start timer"}
          </button>
          <button
            onClick={() => {
              const start = freeSlot(s.blocks, nextHour(), l.minutes);
              actions.open(newBlock(start, start + l.minutes * 60000, id));
            }}
          >
            <CalendarPlus /> Schedule lesson
          </button>
        </div>
      </div>
      <div className="columns">
        <div>
          <section>
            <small className="tag">
              Week {l.week + 1} · {weeks[l.week]}
            </small>
            <h1 className="big">{l.title}</h1>
            <small className="row">
              <Clock3 />
              {l.minutes} min · Lesson {id} of {LESSONS}
            </small>
            <p>{l.body}</p>
            <div className="watch">
              <small>{m.source} · YouTube</small>
              <Ext href={m.url}>
                Watch {m.start} – {m.end}
              </Ext>
              {m.focus}
              {m.newer && (
                <small className="newer">
                  Prefer the 2026 edition? See the chapter “{m.newer.chapter}”.
                  <Ext href={m.newer.url}>From {m.newer.time}</Ext>
                </small>
              )}
            </div>
            <h3>How it works</h3>
            <p>{m.concept}</p>
            <h3>Worked example</h3>
            <p>{m.example}</p>
            <Ext href={l.resource[1]}>{l.resource[0]}</Ext>
            <p className="hint">
              Stop at {m.end} and explain the example from memory. Use local
              tools or AWS Educate for practice. Treat cloud setup in videos as
              a demonstration only.
            </p>
            <label className="row">
              <input
                type="checkbox"
                checked={!!e.read}
                onChange={() => edit(id, { read: !e.read, done: undefined })}
              />
              I can explain the idea
            </label>
            <h3>Try it yourself</h3>
            <p>{l.task}</p>
            <label className="row">
              <input
                type="checkbox"
                checked={!!e.practice}
                onChange={() =>
                  edit(id, { practice: !e.practice, done: undefined })
                }
              />
              I finished the exercise
            </label>
          </section>
          <section>
            <h2>Checkpoint</h2>
            <p>{l.question}</p>
            {l.choices.map((c) => (
              <button
                className={
                  "answer " +
                  (e.answer === c ? (passed ? "correct" : "wrong") : "")
                }
                key={c}
                // Choosing the same wrong answer again is not a new mistake.
                disabled={passed || e.answer === c}
                onClick={() =>
                  edit(id, {
                    answer: c,
                    wrong: (e.wrong || 0) + Number(c !== l.correct),
                  })
                }
              >
                {c}
              </button>
            ))}
            {e.answer &&
              (passed ? (
                <div className="why" role="status">
                  <b>Correct</b>
                  <p>{reasons[id - 1]}</p>
                </div>
              ) : (
                <p role="status">
                  Not that one. Revisit the explanation above and try again.
                </p>
              ))}
            {passed && (
              <button
                className="text"
                onClick={() => edit(id, { answer: undefined, done: undefined })}
              >
                Retake checkpoint
              </button>
            )}
            <div className="row spread wrap">
              <button className="primary" disabled={!complete} onClick={finish}>
                {e.done ? "Reopen lesson" : "Complete lesson"}
              </button>
              <div className="row">
                {id > 1 && (
                  <button onClick={() => actions.study(id - 1)}>
                    <ArrowLeft /> Previous
                  </button>
                )}
                {id < LESSONS && (
                  <button onClick={() => actions.study(id + 1)}>
                    Next lesson <ArrowRight />
                  </button>
                )}
              </div>
            </div>
            {!complete && (
              <small>Check both tasks and answer correctly to finish.</small>
            )}
          </section>
        </div>
        <div>
          <section>
            <h2>Lesson notes</h2>
            <textarea
              aria-label="Lesson notes"
              placeholder="What clicked? What would you like to revisit?"
              value={e.note || ""}
              onChange={(a) => edit(id, { note: a.target.value })}
            />
            <button className="text" onClick={() => actions.notes(id)}>
              <NotebookPen /> Open notebook
            </button>
          </section>
          {related > 0 && (
            <section>
              <h2>Go further</h2>
              <p>
                Exam-style practice on this topic, with an explanation for each
                answer.
              </p>
              <button
                className="outline"
                onClick={() => startQuiz({ kind: "lesson", lesson: id })}
              >
                <GraduationCap /> {plural(related, "question")}
              </button>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
const template =
  "## What I learned\n\n- \n\n## In my own words\n\n\n\n## What confused me\n\n- \n\n## Next step\n\n- [ ] ";
export function Notebook({
  id,
  choose,
  study,
}: {
  id: number;
  choose: (n: number) => void;
  study: (n: number) => void;
}) {
  const s = useStudy(),
    e = s.entries[id] || {},
    note = e.note || "";
  const [search, find] = useState(""),
    [star, filter] = useState(false),
    [mode, view] = useState("Edit");
  const list = lessons.filter(
    (l) =>
      (!star || s.entries[l.id]?.star) &&
      (l.title + " " + (s.entries[l.id]?.note || ""))
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const [exported, report] = useState("");
  const written = lessons.filter((l) => s.entries[l.id]?.note?.trim());
  const words = note.trim() ? note.trim().split(/\s+/).length : 0;
  const heading = (n: number) =>
    "# " + lesson(n).title + "\n\n" + (s.entries[n]?.note || "");
  return (
    <div className="notebook">
      <section>
        <div className="row">
          <input
            type="search"
            aria-label="Search notes"
            placeholder="Search notes"
            value={search}
            onChange={(a) => find(a.target.value)}
          />
          <button
            aria-label="Filter favorites"
            aria-pressed={star}
            className={star ? "gold" : ""}
            onClick={() => filter(!star)}
          >
            <Star />
          </button>
        </div>
        <div className="list">
          {list.map((l) => (
            <button
              key={l.id}
              className={id === l.id ? "selected" : ""}
              onClick={() => {
                choose(l.id);
                report("");
              }}
            >
              {s.entries[l.id]?.star ? "★ " : ""}
              {l.title}
              <small>
                {s.entries[l.id]?.note?.slice(0, 42) || "Week " + (l.week + 1)}
              </small>
            </button>
          ))}
          {!list.length && <p>No matches</p>}
        </div>
      </section>
      <section>
        <div className="row">
          <h2>{lesson(id).title}</h2>
          <button
            aria-label="Favorite note"
            aria-pressed={!!e.star}
            className={e.star ? "gold" : ""}
            onClick={() => edit(id, { star: !e.star })}
          >
            <Star />
          </button>
          <button className="push" onClick={() => study(id)}>
            Lesson <ArrowUpRight />
          </button>
        </div>
        <div className="row tabs">
          {["Edit", "Split", "Preview"].map((m) => (
            <button
              key={m}
              aria-pressed={mode === m}
              onClick={() => view(m)}
              className={mode === m ? "selected" : ""}
            >
              {m}
            </button>
          ))}
          {!note && (
            <button onClick={() => edit(id, { note: template })}>
              Use template
            </button>
          )}
          <button
            className="push"
            disabled={!note.trim()}
            onClick={async () =>
              report(await saveFile(lesson(id).title, "md", heading(id)))
            }
          >
            <Download /> Export .md
          </button>
          {written.length > 1 && (
            <button
              onClick={async () =>
                report(
                  await saveFile(
                    "All notes",
                    "md",
                    written.map((l) => heading(l.id)).join("\n\n---\n\n"),
                  ),
                )
              }
            >
              Export all
            </button>
          )}
        </div>
        {exported && <small role="status">{exported}</small>}
        <div className="editor">
          {mode !== "Preview" && (
            <textarea
              aria-label="Markdown"
              value={note}
              onChange={(a) => edit(id, { note: a.target.value })}
              placeholder="Write Markdown here…"
            />
          )}
          {mode !== "Edit" && (
            <article>
              <Markdown
                remarkPlugins={[gfm]}
                components={{
                  img: () => null,
                  a: ({ href, children }) =>
                    href?.startsWith("https://") ? (
                      <Ext href={href}>{children}</Ext>
                    ) : (
                      <span>{children}</span>
                    ),
                  code: ({ className, children }) => {
                    const lang = className?.replace("language-", "");
                    if (!lang || !hljs.getLanguage(lang))
                      return <code>{children}</code>;
                    return (
                      <code
                        className="hljs"
                        dangerouslySetInnerHTML={{
                          __html: hljs.highlight(String(children), {
                            language: lang,
                          }).value,
                        }}
                      />
                    );
                  },
                }}
              >
                {note || "*Your preview will appear here.*"}
              </Markdown>
            </article>
          )}
        </div>
        <small>{plural(words, "word")}</small>
      </section>
    </div>
  );
}
