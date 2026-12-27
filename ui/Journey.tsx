import { useState, useRef, useEffect } from "react";
import {
  Cloud,
  KeyRound,
  Network,
  Database,
  Zap,
  Activity,
  Terminal,
  PenTool,
  Blocks,
  Flag,
  Gauge,
  Container,
  ShieldCheck,
  Truck,
  BrainCircuit,
  Wallet,
  Check,
  ChevronRight,
  PlayCircle,
} from "lucide-react";
import { weeks, lessons, LESSONS, CORE } from "./course";
import { useStudy } from "./store";
import type { Actions } from "./Study";
import "./journey.css";

const icons = [
  Cloud,
  KeyRound,
  Network,
  Database,
  Zap,
  Activity,
  Terminal,
  PenTool,
  Blocks,
  Flag,
  Gauge,
  Container,
  ShieldCheck,
  Truck,
  BrainCircuit,
  Wallet,
];
function useJourney() {
  const { entries } = useStudy();
  const current = lessons.find((l) => !entries[l.id]?.done);
  const chapters = weeks.map((title, i) => {
    const group = lessons.filter((l) => l.week === i);
    const count = group.filter((l) => entries[l.id]?.done).length;
    const next = group.find((l) => !entries[l.id]?.done) ?? group[0];
    return {
      i,
      title,
      count,
      group,
      next,
      Icon: icons[i],
      status: count === 3 ? "finished" : current?.week === i ? "here" : "ahead",
    };
  });
  return { chapters, current, entries };
}
function Hiker() {
  return (
    <svg viewBox="0 0 64 78" className="hiker" aria-hidden="true">
      <ellipse cx="32" cy="72" rx="25" ry="5" fill="#e78c45" />
      <g
        stroke="#153640"
        strokeWidth="2.4"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path fill="#264855" d="M23 47h16l-2 10 6 10-7 2-8-11-4 9-8-1z" />
        <path fill="#673e33" d="M15 64l9 1 4 5H14zM35 66l8-2 6 5-12 2z" />
        <rect x="8" y="28" width="17" height="23" rx="5" fill="#4a9587" />
        <rect x="6" y="26" width="18" height="7" rx="3" fill="#94cabb" />
        <path fill="#ff9148" d="M18 48l3-16q7-7 15-2l5 18q-11 5-23 0Z" />
        <path d="M23 31l3 15M56 36l-4 35" fill="none" />
        <path d="M35 35l8 8 10-3" fill="none" strokeWidth="9" />
        <path
          d="M35 35l8 8 10-3"
          fill="none"
          stroke="#ffad58"
          strokeWidth="5"
        />
        <circle cx="54" cy="40" r="3.6" fill="#ffc68c" />
        <path fill="#ffc68c" d="M21 13q23-12 24 6v3q1 10-11 10-13 0-13-19Z" />
        <path fill="#302f34" d="M19 13l1 11 7 3 3-10 7-3z" />
        <path fill="#278475" d="M17 17Q16 3 30 3q11-1 14 10l8 3-8 2z" />
        <path d="M39 20v2m-2 4q2 2 4 0" fill="none" strokeWidth="1.6" />
      </g>
    </svg>
  );
}

export function Timeline({ study }: Pick<Actions, "study">) {
  const { chapters, current } = useJourney();
  const position = current?.week ?? chapters.length - 1;
  const viewport = useRef<HTMLDivElement>(null);
  // Center the traveler inside the horizontal scroll area on smaller screens.
  useEffect(() => {
    const el = viewport.current;
    if (el)
      el.scrollLeft =
        (el.scrollWidth * (position + 0.5)) / chapters.length -
        el.clientWidth / 2;
  }, [position, chapters.length]);
  const x = (i: number) => ((i + 0.5) * 100) / chapters.length;
  const y = (i: number) => (i % 2 ? 163 : 87);
  return (
    <section className="journey">
      <div className="row spread">
        <h2>Chapter timeline</h2>
        <small>
          {current
            ? "Lesson " + current.id + " of " + LESSONS
            : "All chapters complete"}
        </small>
      </div>
      <div className="routeViewport" ref={viewport}>
        <div className="track" style={{ minWidth: chapters.length * 85 }}>
          <svg
            className="switchbacks"
            viewBox="0 0 100 250"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {chapters.slice(1).map(({ i }) => (
              <line
                key={i}
                x1={x(i - 1)}
                y1={y(i - 1)}
                x2={x(i)}
                y2={y(i)}
                vectorEffect="non-scaling-stroke"
                strokeLinecap="round"
                strokeWidth="4"
                stroke={chapters[i - 1].count === 3 ? "#37977e" : "#9eb6b0"}
                strokeDasharray={chapters[i - 1].count === 3 ? "none" : "5 8"}
              />
            ))}
          </svg>
          {chapters.map(({ i, title, status, count, next }) => (
            <button
              key={i}
              className={status}
              aria-current={position === i ? "step" : undefined}
              title={next.title}
              onClick={() => study(next.id)}
              style={{ left: x(i) + "%", top: y(i) }}
            >
              <b>
                {position === i ? <Hiker /> : count === 3 ? <Check /> : i + 1}
              </b>
              <span>
                {title}
                <small>
                  {position === i
                    ? current
                      ? "You · Ch. " + (i + 1)
                      : "Summit!"
                    : count + " / 3"}
                </small>
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Roadmap({ study, notes }: Actions) {
  const { chapters, current, entries } = useJourney();
  const [selected, select] = useState(current?.week ?? weeks.length - 1);
  const active = chapters[selected];
  const map = useRef<HTMLDivElement>(null);
  function jump() {
    const i = current?.week ?? weeks.length - 1;
    select(i);
    map.current?.children[i + 1]?.scrollIntoView({
      block: "center",
      behavior: "smooth",
    });
  }
  return (
    <>
      <div className="row spread">
        <p>
          Weeks 1–{CORE} build up to your journal project. Weeks {CORE + 1}–
          {weeks.length} cover the other exam topics, and you can take them
          first.
        </p>
        <button className="outline" onClick={jump}>
          <Flag /> {current ? "Find my place" : "Summit reached"}
        </button>
      </div>
      <div className="trailLayout">
        <div ref={map} className="trail">
          <svg
            viewBox={"0 0 100 " + chapters.length * 100}
            style={{ minHeight: chapters.length * 100 }}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {chapters.slice(1).map(({ i }) => (
              <path
                key={i}
                d={
                  "M " +
                  (i % 2 ? 21 : 79) +
                  " " +
                  (i * 100 - 50) +
                  " c 0 65 " +
                  (i % 2 ? 58 : -58) +
                  " 35 " +
                  (i % 2 ? 58 : -58) +
                  " 100"
                }
                stroke={chapters[i - 1].count === 3 ? "#348878" : "#97aba1"}
                strokeWidth="3"
                strokeDasharray={chapters[i - 1].count === 3 ? "none" : "5 7"}
                vectorEffect="non-scaling-stroke"
                fill="none"
              />
            ))}
          </svg>
          {chapters.map(({ i, title, count, status, Icon }) => (
            <button
              key={i}
              aria-pressed={selected === i}
              className={status}
              onClick={() => select(i)}
            >
              <b>{count === 3 ? <Check /> : <Icon />}</b>
              <span>
                <small>
                  {status === "here" ? "You are here · " : ""}Week {i + 1} ·{" "}
                  {count}/3
                </small>
                {title}
              </span>
            </button>
          ))}
        </div>
        <section className="chapter">
          <div className="eyebrow">
            Chapter {selected + 1} / {weeks.length}
          </div>
          <h2 className="big">{active.title}</h2>
          <progress
            aria-label="Chapter progress"
            value={active.count}
            max={3}
          />
          {active.group.map((l) => (
            <button key={l.id} className="line" onClick={() => study(l.id)}>
              {entries[l.id]?.done ? (
                <Check className="green" />
              ) : (
                <PlayCircle />
              )}
              <span>
                {l.title}
                <small>
                  {l.minutes} min ·{" "}
                  {entries[l.id]?.done
                    ? "Completed"
                    : entries[l.id]?.read || entries[l.id]?.practice
                      ? "In progress"
                      : l.id === current?.id
                        ? "Up next"
                        : "Open lesson"}
                </small>
              </span>
              <ChevronRight className="push" />
            </button>
          ))}
          <h3>Chapter checkpoint</h3>
          <p>{active.group[2].question}</p>
          <small>
            {active.count === 3
              ? "All three lessons complete"
              : "Finish all three lesson checks to clear this chapter."}
          </small>
          <div className="row">
            <button className="primary" onClick={() => study(active.next.id)}>
              {active.count === 3 ? "Review" : "Study chapter"}
            </button>
            <button onClick={() => notes(active.next.id)}>Notes</button>
          </div>
        </section>
      </div>
    </>
  );
}
