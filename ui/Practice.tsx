import { useEffect, useRef, useState } from "react";
import { format } from "date-fns";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Flag,
  GraduationCap,
  Layers,
  RotateCcw,
  X,
  Zap,
} from "lucide-react";
import { bank, byId, domains, type Question } from "./bank";
import { cards, grade, queue, wait, NEW_PER_DAY } from "./cards";
import { lesson } from "./course";
import { plural, type Quiz } from "./model";
import {
  build,
  choose,
  EXAM,
  isExam,
  isRight,
  known,
  mastery,
  missed,
  options,
  readiness,
  record,
  score,
  type Mode,
} from "./quiz";
import { Meter, Tabs } from "./parts";
import { current, studied, update, useStudy } from "./store";
import { go } from "./nav";

export function startQuiz(mode: Mode) {
  const running = current().quiz;
  // Never throw away an exam in progress. Show it so the user can decide.
  if (!running || running.done || !isExam(running))
    update({ quiz: build(current(), mode) });
  go("practice");
}
export function Readiness() {
  const s = useStudy();
  return (
    <>
      <div className="hours">
        <strong>{readiness(s)}%</strong> of the question bank mastered, weighted
        like the exam
      </div>
      {mastery(s).map((d) => (
        <div key={d.name} className="domain">
          <div className="row spread">
            <span>{d.name}</span>
            <small>
              {d.right} / {d.total}
            </small>
          </div>
          <Meter
            value={d.right}
            max={d.total}
            label={`${d.name}: ${d.right} of ${d.total} questions last answered correctly, ${d.seen} tried`}
          />
        </div>
      ))}
    </>
  );
}
export function Practice({ detail }: { detail: string }) {
  const { quiz } = useStudy();
  const tab = detail === "cards" ? "cards" : "";
  return (
    <>
      <Tabs
        items={[
          ["", "Questions"],
          ["cards", "Flashcards"],
        ]}
        active={tab}
        pick={(id) => go("practice", id)}
      />
      {tab ? (
        <Flashcards />
      ) : !quiz || !known(quiz).length ? (
        <Start />
      ) : quiz.done ? (
        <Results quiz={quiz} />
      ) : (
        <Run key={quiz.started} quiz={quiz} />
      )}
    </>
  );
}
function Start() {
  const s = useStudy();
  const wrong = missed(s).length;
  return (
    <div className="columns">
      <div>
        <section>
          <h2>Practice questions</h2>
          <p>
            {bank.length} original questions based on the Cloud Practitioner
            (CLF-C02) exam guide. Mistakes come back first.
          </p>
          <div className="modes">
            <button onClick={() => startQuiz({ kind: "quick" })}>
              <Zap />
              <b>Quick 10</b>
              <small>All domains, with feedback after each question</small>
            </button>
            <button
              disabled={!wrong}
              onClick={() => startQuiz({ kind: "missed" })}
            >
              <RotateCcw />
              <b>Fix mistakes</b>
              <small>
                {wrong
                  ? plural(wrong, "question") + " to correct"
                  : "Nothing to correct right now"}
              </small>
            </button>
            <button onClick={() => startQuiz({ kind: "exam" })}>
              <GraduationCap />
              <b>Mock exam</b>
              <small>
                {EXAM.questions} questions in {EXAM.minutes} minutes, answers at
                the end
              </small>
            </button>
          </div>
          <h3>One domain at a time</h3>
          {domains.map((d, i) => (
            <button
              key={d.name}
              className="line"
              onClick={() => startQuiz({ kind: "domain", domain: i })}
            >
              {d.name}
              <small>{d.weight}% of the exam</small>
              <ArrowRight />
            </button>
          ))}
        </section>
        <section>
          <h2>Recent results</h2>
          {s.results.length ? (
            [...s.results]
              .sort((a, b) => b.at - a.at)
              .slice(0, 8)
              .map((r) => (
                <div className="line" key={r.at + r.mode}>
                  {r.mode}
                  <small>{format(r.at, "MMM d, h:mm a")}</small>
                  <b className="score">
                    {r.right} / {r.total}
                  </b>
                </div>
              ))
          ) : (
            <p>Your scores will appear here.</p>
          )}
        </section>
      </div>
      <section>
        <h2>Exam readiness</h2>
        <Readiness />
        <p className="hint">
          The real exam has 50 scored and 15 unscored questions and needs 700
          out of 1,000. AWS does not publish how that maps to a percentage, so
          aim for a steady 80% or more here.
        </p>
      </section>
    </div>
  );
}
function finish(quiz: Quiz) {
  const s = current();
  const now = Date.now();
  const exam = isExam(quiz);
  // Practice counts what was answered. An exam counts blanks as wrong.
  const ids = exam ? known(quiz) : quiz.checked;
  if (!ids.length || (exam && !Object.keys(quiz.picks).length))
    return update({ quiz: null });
  const next = { ...quiz, ids, checked: ids, done: true, at: 0 };
  studied({
    quiz: next,
    answers: exam ? record(s, ids, quiz, now) : s.answers,
    results: [...s.results, { at: now, mode: quiz.mode, ...score(next) }].slice(
      -200,
    ),
  });
}
function Clock({ quiz }: { quiz: Quiz }) {
  const end = quiz.started + EXAM.minutes * 60000;
  const [left, set] = useState(end - Date.now());
  const latest = useRef(quiz);
  latest.current = quiz;
  useEffect(() => {
    const beat = setInterval(() => {
      set(end - Date.now());
      if (Date.now() >= end) {
        clearInterval(beat);
        finish(latest.current);
      }
    }, 1000);
    return () => clearInterval(beat);
  }, [end]);
  const s = Math.max(0, Math.ceil(left / 1000));
  return (
    <b role="timer" className={s < 300 ? "wrong" : ""}>
      {Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")} left
    </b>
  );
}
function Run({ quiz }: { quiz: Quiz }) {
  const exam = isExam(quiz);
  const ids = known(quiz);
  const at = Math.min(quiz.at, ids.length - 1);
  const q = byId.get(ids[at])!;
  const picks = quiz.picks[q.id] || [];
  const checked = quiz.checked.includes(q.id);
  const flagged = quiz.flagged.includes(q.id);
  const last = at === ids.length - 1;
  const list = options(q, quiz.started);
  const blank = ids.filter((id) => !quiz.picks[id]?.length).length;
  const [leaving, ask] = useState<"" | "leave" | "submit">("");
  const change = (patch: Partial<Quiz>) =>
    update({ quiz: { ...quiz, ...patch } });
  const move = (n: number) => {
    ask("");
    change({ at: n });
  };
  function check(chosen: string[]) {
    const next = {
      ...quiz,
      picks: { ...quiz.picks, [q.id]: chosen },
      checked: [...quiz.checked, q.id],
    };
    studied({
      quiz: next,
      answers: record(current(), [q.id], next, Date.now()),
    });
  }
  function pick(option: string) {
    if (checked) return;
    const chosen = choose(q, picks, option);
    if (!exam && q.right.length === 1) check([option]);
    else change({ picks: { ...quiz.picks, [q.id]: chosen } });
  }
  const ready = exam || checked || picks.length === q.right.length;
  function forward() {
    if (!ready) return;
    if (!exam && !checked) return check(picks);
    if (!last) return move(at + 1);
    if (exam) return ask("submit");
    finish(quiz);
  }
  const act = useRef({ pick, forward, list });
  act.current = { pick, forward, list };
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        document.querySelector("[role=dialog]") ||
        target.closest("input,textarea,select")
      )
        return;
      const option = act.current.list[Number(e.key) - 1];
      if (option) act.current.pick(option);
      // Enter moves on, even while the chosen answer still has focus.
      if (e.key === "Enter") {
        if (target.closest("a,button") && !target.closest(".answer,.grid"))
          return;
        e.preventDefault();
        act.current.forward();
      }
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, []);
  return (
    <div className={exam ? "columns" : "single"}>
      <section className="question">
        <div className="row spread topline">
          <small className="tag">
            {quiz.mode} · {at + 1} of {ids.length}
          </small>
          {exam && <Clock quiz={quiz} />}
          <button
            onClick={() =>
              exam ? ask(leaving === "leave" ? "" : "leave") : finish(quiz)
            }
          >
            {exam ? "Leave exam" : "End quiz"}
          </button>
        </div>
        <Meter
          value={exam ? ids.length - blank : quiz.checked.length}
          max={ids.length}
          label={
            (exam ? ids.length - blank : quiz.checked.length) +
            " of " +
            ids.length +
            " answered"
          }
        />
        {leaving && (
          <div className="ask" role="alert">
            <span>
              {leaving === "leave"
                ? "Leave without a score? Your answers will be discarded."
                : blank
                  ? plural(blank, "question") + " still blank. Submit anyway?"
                  : "Every question is answered. Submit the exam?"}
            </span>
            <button
              className="outline"
              onClick={() =>
                leaving === "leave" ? update({ quiz: null }) : finish(quiz)
              }
            >
              {leaving === "leave" ? "Discard exam" : "Submit exam"}
            </button>
            <button onClick={() => ask("")}>Keep going</button>
          </div>
        )}
        <h2 className="ask-title">{q.question}</h2>
        {list.map((option, i) => {
          const on = picks.includes(option);
          const right = q.right.includes(option);
          return (
            <button
              key={option}
              className={
                "answer" +
                (checked
                  ? right
                    ? " correct"
                    : on
                      ? " wrong"
                      : ""
                  : on
                    ? " chosen"
                    : "")
              }
              aria-pressed={on}
              disabled={checked}
              onClick={() => pick(option)}
            >
              <span className="number">
                {checked && right ? (
                  <Check aria-label="Right answer" />
                ) : checked && on ? (
                  <X aria-label="Your answer, wrong" />
                ) : (
                  i + 1
                )}
              </span>
              {option}
            </button>
          );
        })}
        {checked && <Why q={q} right={isRight(q, picks)} />}
        <div className="row spread moves">
          <button disabled={at === 0} onClick={() => move(at - 1)}>
            <ArrowLeft /> Back
          </button>
          {exam && (
            <button
              className={flagged ? "gold" : ""}
              aria-pressed={flagged}
              onClick={() =>
                change({
                  flagged: flagged
                    ? quiz.flagged.filter((id) => id !== q.id)
                    : [...quiz.flagged, q.id],
                })
              }
            >
              <Flag /> {flagged ? "Flagged" : "Flag for review"}
            </button>
          )}
          <button className="primary" disabled={!ready} onClick={forward}>
            {!exam && !checked
              ? "Check answer"
              : last
                ? exam
                  ? "Submit exam"
                  : "See results"
                : "Next"}
            <ArrowRight />
          </button>
        </div>
        <small className="keys">
          Press 1-{list.length} to choose and Enter to continue.
        </small>
      </section>
      {exam && (
        <section>
          <h2>Questions</h2>
          <div className="grid">
            {ids.map((id, i) => (
              <button
                key={id}
                aria-current={i === at ? "true" : undefined}
                aria-label={
                  "Question " +
                  (i + 1) +
                  (quiz.picks[id]?.length ? ", answered" : ", blank") +
                  (quiz.flagged.includes(id) ? ", flagged" : "")
                }
                className={
                  (quiz.picks[id]?.length ? "filled" : "") +
                  (quiz.flagged.includes(id) ? " flagged" : "")
                }
                onClick={() => move(i)}
              >
                {i + 1}
              </button>
            ))}
          </div>
          <small>
            {ids.length - blank} answered · {quiz.flagged.length} flagged. You
            can leave this page and come back while the clock runs.
          </small>
          <button className="outline submit" onClick={() => ask("submit")}>
            Submit exam
          </button>
        </section>
      )}
    </div>
  );
}
function Why({ q, right }: { q: Question; right: boolean }) {
  return (
    <div className="why" role="status">
      <b>{right ? "Correct" : "Not quite"}</b>
      <p>{q.why}</p>
      {q.lesson > 0 && (
        <button className="text" onClick={() => go("lesson", q.lesson)}>
          Lesson {q.lesson}: {lesson(q.lesson).title} <ArrowRight />
        </button>
      )}
    </div>
  );
}
function Results({ quiz }: { quiz: Quiz }) {
  const { right, total } = score(quiz);
  const items = known(quiz).map((id) => byId.get(id)!);
  const wrong = items.filter((q) => !isRight(q, quiz.picks[q.id]));
  const percent = Math.round((right / total) * 100);
  return (
    <div className="columns">
      <section>
        <small className="tag">{quiz.mode}</small>
        <h2 className="big">
          {right} of {total} right · {percent}%
        </h2>
        <p>
          {percent >= 80
            ? "Strong result. Keep it steady across a few more rounds."
            : percent >= 60
              ? "Good base. Read the explanations below, then try the mistakes again."
              : "Worth another pass. Open the linked lessons before you retry."}
        </p>
        <div className="row">
          <button
            className="primary"
            onClick={() => {
              update({ quiz: null });
            }}
          >
            Done
          </button>
          {wrong.length > 0 && (
            <button onClick={() => startQuiz({ kind: "missed" })}>
              <RotateCcw /> Fix mistakes
            </button>
          )}
        </div>
        {wrong.length > 0 && <h3>Review {plural(wrong.length, "mistake")}</h3>}
        {wrong.map((q) => (
          <details key={q.id} className="review">
            <summary>{q.question}</summary>
            <small>
              Your answer: {quiz.picks[q.id]?.join(" + ") || "left blank"}
            </small>
            <small className="green">Right answer: {q.right.join(" + ")}</small>
            <p>{q.why}</p>
            {q.lesson > 0 && (
              <button className="text" onClick={() => go("lesson", q.lesson)}>
                Lesson {q.lesson}: {lesson(q.lesson).title} <ArrowRight />
              </button>
            )}
          </details>
        ))}
      </section>
      <section>
        <h2>By domain</h2>
        {domains.map((d, i) => {
          const all = items.filter((q) => q.domain === i);
          const good = all.filter((q) => isRight(q, quiz.picks[q.id])).length;
          if (!all.length) return null;
          return (
            <div key={d.name} className="domain">
              <div className="row spread">
                <span>{d.name}</span>
                <small>
                  {good} / {all.length}
                </small>
              </div>
              <Meter
                value={good}
                max={all.length}
                label={`${d.name}: ${good} of ${all.length} right`}
              />
            </div>
          );
        })}
      </section>
    </div>
  );
}
const ratings = [
  ["again", "Again"],
  ["good", "Good"],
  ["easy", "Easy"],
] as const;
function Flashcards() {
  const s = useStudy();
  const [extra, more] = useState(0);
  const { due, fresh } = queue(s, Date.now(), extra);
  const card = due[0] || fresh[0];
  const key = card ? card.id + (s.cards[card.id]?.at || 0) : "";
  const [open, flip] = useState("");
  const shown = open === key;
  function rate(rating: (typeof ratings)[number][0]) {
    const now = Date.now();
    const { cards } = current();
    studied({
      cards: { ...cards, [card.id]: grade(cards[card.id], rating, now) },
    });
  }
  const act = useRef({ rate, shown, key, flip });
  act.current = { rate, shown, key, flip };
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      const { key, shown } = act.current;
      if (
        !key ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        document.querySelector("[role=dialog]") ||
        target.closest("input,textarea,select,a,button")
      )
        return;
      if (!shown && (e.key === " " || e.key === "Enter")) {
        e.preventDefault();
        act.current.flip(key);
      } else if (shown && ratings[Number(e.key) - 1])
        act.current.rate(ratings[Number(e.key) - 1][0]);
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, []);
  // Take focus from the link that opened this page so Space flips the card.
  const table = useRef<HTMLElement>(null);
  useEffect(() => table.current?.focus({ preventScroll: true }), []);
  const learned = Object.values(s.cards).filter((c) => c.step >= 3).length;
  return (
    <div className="columns">
      <section className="question" ref={table} tabIndex={-1}>
        {card ? (
          <>
            <div className="row spread">
              <small className="tag">
                {s.cards[card.id] ? "Review" : "New card"}
              </small>
              <small>
                {due.length} due · {fresh.length} new
              </small>
            </div>
            <div className="flash" aria-live="polite">
              <h2>{card.front}</h2>
              {shown && (
                <>
                  <b>{card.back}</b>
                  {card.extra && <p>{card.extra}</p>}
                </>
              )}
            </div>
            <div className="row rate">
              {shown ? (
                ratings.map(([id, name], i) => (
                  <button
                    key={id}
                    className="outline"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      rate(id);
                    }}
                  >
                    {name}
                    <small>
                      {wait(s.cards[card.id], id)
                        ? plural(wait(s.cards[card.id], id), "day")
                        : "today"}{" "}
                      · {i + 1}
                    </small>
                  </button>
                ))
              ) : (
                <button
                  className="primary"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    flip(key);
                  }}
                >
                  Show answer
                </button>
              )}
            </div>
            <small className="keys">
              {shown
                ? "Press 1, 2 or 3 to say how well you knew it."
                : (card.id.startsWith("s-")
                    ? "Name the AWS service. "
                    : "Explain it aloud. ") + "Space shows the answer."}
            </small>
          </>
        ) : (
          <div className="flash">
            <Layers />
            <h2>All caught up</h2>
            <p>Cards return when you are about to forget them.</p>
            {Object.keys(s.cards).length < cards.length && (
              <button
                className="outline"
                onClick={() => more(extra + NEW_PER_DAY)}
              >
                Learn {NEW_PER_DAY} more
              </button>
            )}
          </div>
        )}
      </section>
      <section>
        <h2>Your deck</h2>
        <div className="domain">
          <div className="row spread">
            <span>Started</span>
            <small>
              {Object.keys(s.cards).length} / {cards.length}
            </small>
          </div>
          <Meter
            value={Object.keys(s.cards).length}
            max={cards.length}
            label={`${Object.keys(s.cards).length} of ${cards.length} cards started`}
          />
        </div>
        <div className="domain">
          <div className="row spread">
            <span>Known for a week or longer</span>
            <small>
              {learned} / {cards.length}
            </small>
          </div>
          <Meter
            value={learned}
            max={cards.length}
            label={`${learned} of ${cards.length} cards known for a week or longer`}
          />
        </div>
        <p>
          {NEW_PER_DAY} new cards a day. "Good" waits longer each time and
          "Again" brings the card back today.
        </p>
      </section>
    </div>
  );
}
