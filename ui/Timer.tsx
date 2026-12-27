import { useEffect, useState } from "react";
import { Pause, Play, Square } from "lucide-react";
import { lesson } from "./course";
import { elapsed, logFocus, plural, type Timer } from "./model";
import { current, studied, update, useStudy } from "./store";
import { Dialog } from "./parts";

export function startTimer(id: number) {
  const now = Date.now();
  update({ timer: { id, began: now, since: now, spent: 0 } });
}
const clock = (ms: number) => {
  const s = Math.floor(ms / 1000);
  const two = (n: number) => String(n).padStart(2, "0");
  return (
    (s >= 3600 ? Math.floor(s / 3600) + ":" : "") +
    two(Math.floor(s / 60) % 60) +
    ":" +
    two(s % 60)
  );
};
export function TimerPill({ study }: { study: (id: number) => void }) {
  const { timer } = useStudy();
  const [, tick] = useState(0);
  const [finish, ask] = useState(false);
  useEffect(() => {
    if (!timer?.since) return;
    const beat = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(beat);
  }, [timer?.since]);
  if (!timer) return null;
  const pause = () =>
    update({ timer: { ...timer, spent: elapsed(timer), since: undefined } });
  return (
    <>
      <span className="pill">
        <button className="text" onClick={() => study(timer.id)}>
          <b role="timer">{clock(elapsed(timer))}</b>
          <span>{lesson(timer.id).title}</span>
        </button>
        {timer.since ? (
          <button aria-label="Pause timer" title="Pause" onClick={pause}>
            <Pause />
          </button>
        ) : (
          <button
            aria-label="Resume timer"
            title="Resume"
            onClick={() => update({ timer: { ...timer, since: Date.now() } })}
          >
            <Play />
          </button>
        )}
        <button
          aria-label="Finish timer"
          title="Finish and log"
          onClick={() => {
            if (timer.since) pause();
            ask(true);
          }}
        >
          <Square />
        </button>
      </span>
      {finish && <Finish timer={timer} close={() => ask(false)} />}
    </>
  );
}
function Finish({ timer, close }: { timer: Timer; close: () => void }) {
  const measured = Math.round(elapsed(timer) / 60000);
  const [text, set] = useState(String(measured));
  const [end] = useState(Date.now());
  const minutes = Number(text);
  const valid =
    Number.isInteger(minutes) &&
    minutes >= 1 &&
    minutes <= Math.max(1, measured);
  return (
    <Dialog title="Log study time" close={close}>
      <p>{lesson(timer.id).title}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          const start = Math.min(timer.began, end - minutes * 60000);
          studied({
            timer: null,
            blocks: logFocus(current().blocks, timer.id, start, end, minutes),
          });
          close();
        }}
      >
        <label>
          Minutes studied
          <input
            type="number"
            min={1}
            max={Math.max(1, measured)}
            value={text}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <small>
          {measured > 180
            ? "The timer ran for " +
              plural(measured, "minute") +
              ". Lower this if you forgot to stop it."
            : "This is added to your calendar and weekly goal."}
        </small>
        <div className="row spread">
          <button
            type="button"
            onClick={() => {
              update({ timer: null });
              close();
            }}
          >
            Discard
          </button>
          <button className="primary" disabled={!valid}>
            Log time
          </button>
        </div>
      </form>
    </Dialog>
  );
}
