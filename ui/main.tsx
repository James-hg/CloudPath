import { createRoot } from "react-dom/client";
import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  Map,
  CalendarDays,
  NotebookPen,
  ChartNoAxesColumn,
  GraduationCap,
  FlaskConical,
  Library,
  Sun,
  Moon,
  ChevronRight,
  Plus,
  PanelLeft,
  HardDrive,
  Search as Magnifier,
} from "lucide-react";
import { format } from "date-fns";
import { lessons, LESSONS } from "./course";
import { freeSlot, newBlock, nextHour, type Block } from "./model";
import {
  update,
  load,
  loaded,
  flush,
  useStudy,
  useStatus,
  useResets,
} from "./store";
import { Dashboard } from "./Dashboard";
import { Progress } from "./Progress";
import { Planner, Session } from "./Planner";
import { Roadmap, LessonPage, Notebook, type Actions } from "./Study";
import { Practice } from "./Practice";
import { Labs } from "./Labs";
import { Services } from "./Library";
import { Search } from "./Search";
import { TimerPill } from "./Timer";
import { Safe } from "./parts";
import { WEB } from "./backend";
import { DemoBar } from "./DemoBar";
import { go, pages, useRoute } from "./nav";
import "@fontsource-variable/inter";
import "@fontsource-variable/manrope";
import "./style.css";
import "./study.css";

const icons = [
  LayoutDashboard,
  Map,
  GraduationCap,
  FlaskConical,
  Library,
  CalendarDays,
  NotebookPen,
  ChartNoAxesColumn,
];
const title = (page: string) => page[0].toUpperCase() + page.slice(1);
const lessonId = (text: string) =>
  lessons.some((l) => String(l.id) === text) ? Number(text) : 0;
function App() {
  const s = useStudy(),
    status = useStatus();
  const { page, detail } = useRoute();
  const [last, remember] = useState(1),
    [block, open] = useState<Block>(),
    [compact, fold] = useState(false),
    [finding, find] = useState(false);
  const [now, tick] = useState(Date.now());
  const id = lessonId(detail) || last;
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 15000);
    function keys(e: KeyboardEvent) {
      if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey) return;
      const typing = (e.target as HTMLElement).closest?.("textarea");
      if (e.key === "b" && !typing) {
        e.preventDefault();
        fold((v) => !v);
      }
      if (e.key === "k") {
        e.preventDefault();
        if (!document.querySelector("[role=dialog]")) find(true);
      }
    }
    window.addEventListener("keydown", keys);
    return () => {
      clearInterval(timer);
      window.removeEventListener("keydown", keys);
    };
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
    open(undefined);
  }, [page, detail]);
  useEffect(() => {
    if (page === "lesson" || page === "notebook") remember(id);
  }, [page, id]);
  // The whole window follows the theme, including the area behind the page.
  useEffect(() => {
    document.documentElement.classList.toggle("dark", s.dark);
  }, [s.dark]);
  if (!loaded())
    return (
      <div className="opening">
        <button onClick={load}>{status}</button>
      </div>
    );
  const actions: Actions = {
    study: (n) => go("lesson", n),
    notes: (n) => go("notebook", n),
    open,
  };
  const done = lessons.filter((l) => s.entries[l.id]?.done).length;
  const percent = Math.round((done / LESSONS) * 100);
  const name = page === "lesson" ? "Lesson" : title(page);
  return (
    <div
      className={
        "shell" + (s.dark ? " dark" : "") + (compact ? " compact" : "")
      }
    >
      <aside>
        <div className="brand">
          <img src={new URL("../logo.svg", import.meta.url).href} alt="" />
          <span>CloudPath</span>
        </div>
        <small>Workspace</small>
        <nav aria-label="Main">
          {pages.map((p, i) => {
            const Icon = icons[i];
            const active = (page === "lesson" ? "roadmap" : page) === p;
            return (
              <button
                title={title(p)}
                key={p}
                className={active ? "active" : ""}
                aria-current={active ? "page" : undefined}
                onClick={() => go(p)}
              >
                <Icon />
                <span>{title(p)}</span>
              </button>
            );
          })}
        </nav>
        <div className="bottom">
          <div className="sideprogress">
            <div className="row spread">
              AWS foundations <b>{percent}%</b>
            </div>
            <progress aria-label="Course progress" max={LESSONS} value={done} />
            {done} of {LESSONS} lessons
          </div>
          <button
            title="Toggle theme"
            onClick={() => update({ dark: !s.dark })}
          >
            {s.dark ? <Sun /> : <Moon />}
            <span>{s.dark ? "Light" : "Dark"} mode</span>
          </button>
          <button title={status} onClick={() => flush()}>
            <HardDrive />
            <span>{status}</span>
          </button>
        </div>
      </aside>
      <main>
        {WEB && <DemoBar />}
        <header className="row">
          <button
            className="fold"
            aria-label="Toggle sidebar"
            onClick={() => fold(!compact)}
          >
            <PanelLeft />
          </button>
          <span className="crumb">AWS study</span>
          <ChevronRight className="crumb" />
          <b>{name}</b>
          <span className="push row">
            <TimerPill study={actions.study} />
            <button className="outline find" onClick={() => find(true)}>
              <Magnifier />
              <span>Search</span>
              <kbd>⌘K</kbd>
            </button>
            <span className="row date">
              <CalendarDays />
              {format(now, "EEEE, MMMM d")}
            </span>
          </span>
        </header>
        <div className="content">
          {status.includes("failed") && (
            <p role="alert">
              {status}. Your latest edits are still in this window. Keep it open
              until this message disappears.
            </p>
          )}
          {page !== "lesson" && (
            <div className="row spread heading">
              <h1>{page === "overview" ? "Study overview" : name}</h1>
              {page === "overview" && (
                <button
                  className="outline"
                  onClick={() => {
                    const start = freeSlot(s.blocks, nextHour());
                    open(newBlock(start, start + 3600000));
                  }}
                >
                  <Plus />
                  Plan session
                </button>
              )}
            </div>
          )}
          <Safe page={page + detail}>
            {page === "overview" && <Dashboard actions={actions} now={now} />}
            {page === "roadmap" && <Roadmap {...actions} />}
            {page === "practice" && <Practice detail={detail} />}
            {page === "labs" && <Labs detail={detail} />}
            {page === "services" && <Services key={detail} detail={detail} />}
            {page === "calendar" && <Planner open={open} />}
            {page === "notebook" && (
              <Notebook id={id} choose={actions.notes} study={actions.study} />
            )}
            {page === "progress" && <Progress actions={actions} now={now} />}
            {page === "lesson" && (
              <LessonPage key={id} actions={actions} id={id} />
            )}
          </Safe>
        </div>
        {WEB && <DemoBar foot />}
      </main>
      {block && (
        <Session
          key={block.id}
          original={block}
          close={() => open(undefined)}
          study={actions.study}
        />
      )}
      {finding && <Search close={() => find(false)} />}
    </div>
  );
}
// A reset rebuilds the screen, so no open quiz, draft or list carries over.
function Root() {
  return (
    <Safe key={useResets()} page="">
      <App />
    </Safe>
  );
}
createRoot(document.getElementById("root")!).render(<Root />);
