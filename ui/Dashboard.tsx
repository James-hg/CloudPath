import {
  ArrowRight,
  ChevronRight,
  BookOpen,
  Flame,
  Clock3,
  Check,
  Flag,
  CalendarPlus,
  Layers,
  RotateCcw,
  GraduationCap,
} from "lucide-react";
import { format, subDays } from "date-fns";
import { lessons, weeks, LESSONS } from "./course";
import {
  day,
  duration,
  streak,
  label,
  plural,
  freeSlot,
  newBlock,
  nextHour,
} from "./model";
import { useStudy } from "./store";
import { queue } from "./cards";
import { missed as mistakes, readiness } from "./quiz";
import { startQuiz } from "./Practice";
import { Timeline } from "./Journey";
import { Goal } from "./Goal";
import { go } from "./nav";
import { type Actions } from "./Study";

export function Dashboard({ now, actions }: { now: number; actions: Actions }) {
  const s = useStudy();
  const { open } = actions;
  const next =
    lessons.find((l) => !s.entries[l.id]?.done) || lessons[LESSONS - 1];
  const done = lessons.filter((l) => s.entries[l.id]?.done).length;
  const today = s.blocks
    .filter((b) => day(b.start) === day(now))
    .sort((a, b) => a.start - b.start);
  // Older sessions stay in the calendar. Two weeks is enough to catch up on.
  const unfinished = s.blocks
    .filter(
      (b) => b.end < now && b.end > +subDays(now, 14) && b.logged < duration(b),
    )
    .sort((a, b) => b.start - a.start);
  const { due, fresh } = queue(s, now);
  const wrong = mistakes(s).length;
  const metrics: [typeof BookOpen, string, string][] = [
    [BookOpen, "Lessons completed", done + " / " + LESSONS],
    [Flame, "Study streak", plural(streak(s, now), "day")],
    [
      Clock3,
      "Time studied",
      (s.blocks.reduce((v, b) => v + b.logged, 0) / 60).toFixed(1) + " hrs",
    ],
  ];
  return (
    <>
      <div className="hero">
        <div className="eyebrow">
          <Flag />
          {done === LESSONS
            ? "Course complete"
            : done
              ? "Continue learning"
              : "Start your journey"}
        </div>
        <h2>{next.title}</h2>
        <div className="row meta">
          Week {next.week + 1} · Lesson {next.id}
          <span />
          <Clock3 />
          {next.minutes} min
        </div>
        <button className="primary" onClick={() => actions.study(next.id)}>
          {done === LESSONS ? "Review" : done ? "Continue" : "Start lesson"}
          <ArrowRight />
        </button>
      </div>
      <Timeline study={actions.study} />
      <div className="stats">
        {metrics.map(([Icon, text, value]) => (
          <section key={text} className="row">
            <div className="badge">
              <Icon />
            </div>
            <div>
              <small>{text}</small>
              <strong>{value}</strong>
            </div>
          </section>
        ))}
      </div>
      <div className="columns">
        <div>
          <section>
            <div className="row spread">
              <h2>Today’s schedule</h2>
              <button className="text" onClick={() => go("calendar")}>
                Calendar <ChevronRight />
              </button>
            </div>
            {today.length ? (
              today.map((b) => (
                <button className="line" key={b.id} onClick={() => open(b)}>
                  <Clock3 />
                  {format(b.start, "h:mm a")} · {label(b)}
                  <small>
                    {b.logged >= duration(b)
                      ? "Completed"
                      : b.logged
                        ? b.logged + " of " + duration(b) + " min"
                        : duration(b) + " min"}
                  </small>
                </button>
              ))
            ) : (
              <div className="empty">
                <CalendarPlus />
                <div>
                  <b>No sessions planned</b>
                  <small>Set aside time for your next lesson.</small>
                </div>
                <button
                  className="outline push"
                  onClick={() => {
                    const start = freeSlot(s.blocks, nextHour());
                    open(newBlock(start, start + 3600000));
                  }}
                >
                  Add time
                </button>
              </div>
            )}
          </section>
          <section>
            <div className="row spread">
              <h2>
                Week {next.week + 1} · {weeks[next.week]}
              </h2>
              <button className="text" onClick={() => go("roadmap")}>
                Roadmap <ChevronRight />
              </button>
            </div>
            {lessons
              .filter((l) => l.week === next.week)
              .map((l) => (
                <button
                  className="line"
                  key={l.id}
                  onClick={() => actions.study(l.id)}
                >
                  <span className="number">
                    {s.entries[l.id]?.done ? <Check /> : l.id}
                  </span>
                  {l.title}
                  <small>{l.minutes} min</small>
                  <ChevronRight />
                </button>
              ))}
          </section>
        </div>
        <div>
          <section>
            <h2>Daily review</h2>
            <button className="line" onClick={() => go("practice", "cards")}>
              <Layers />
              Flashcards
              <small>
                {due.length + fresh.length
                  ? due.length + " due · " + fresh.length + " new"
                  : "Done for today"}
              </small>
            </button>
            <button
              className="line"
              onClick={() =>
                startQuiz(wrong ? { kind: "missed" } : { kind: "quick" })
              }
            >
              {wrong ? <RotateCcw /> : <GraduationCap />}
              {s.quiz && !s.quiz.done
                ? "Resume practice"
                : wrong
                  ? "Fix mistakes"
                  : "Quick 10 questions"}
              <small>
                {wrong
                  ? plural(wrong, "question")
                  : readiness(s) + "% exam ready"}
              </small>
            </button>
          </section>
          <Goal now={now} link />
          {unfinished.length > 0 && (
            <section>
              <h2>Unfinished sessions</h2>
              {unfinished.slice(0, 5).map((b) => (
                <button key={b.id} className="line" onClick={() => open(b)}>
                  {label(b)}
                  <small>{format(b.start, "MMM d")}</small>
                </button>
              ))}
              {unfinished.length > 5 && (
                <small>and {unfinished.length - 5} more in the calendar</small>
              )}
            </section>
          )}
        </div>
      </div>
    </>
  );
}
