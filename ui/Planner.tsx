import FullCalendar from "@fullcalendar/react";
import grid from "@fullcalendar/daygrid";
import time from "@fullcalendar/timegrid";
import interaction from "@fullcalendar/interaction";
import { format, addHours, addMinutes } from "date-fns";
import { memo, useMemo, useState } from "react";
import { Trash2, Plus, ArrowUpRight } from "lucide-react";
import { lessons, lesson } from "./course";
import {
  blockAt,
  duration,
  freeSlot,
  label,
  newBlock,
  nextHour,
  overlaps,
  plan,
  type Block,
} from "./model";
import { studied, update, useStudy } from "./store";
import { Dialog } from "./parts";

// The clock redraws the app every few seconds. Keep that from interrupting a drag.
export const Planner = memo(function Planner({
  open,
}: {
  open: (b: Block) => void;
}) {
  const s = useStudy();
  const [error, warn] = useState("");
  const events = useMemo(
    () =>
      s.blocks.map((b) => {
        const full = b.logged >= duration(b);
        return {
          id: b.id,
          title: (full ? "✓ " : b.logged ? "◐ " : "") + label(b),
          start: b.start,
          end: b.end,
          backgroundColor: full
            ? "#217866"
            : b.end < Date.now()
              ? "#846678"
              : "#be5828",
        };
      }),
    [s.blocks],
  );
  return (
    <>
      <div className="row spread">
        <p>
          Drag across a time range to plan. Move a session or resize its lower
          edge.
        </p>
        <button
          className="primary"
          onClick={() => {
            const start = freeSlot(s.blocks, nextHour());
            open(newBlock(start, start + 3600000));
          }}
        >
          <Plus /> New session
        </button>
      </div>
      {error && (
        <button role="alert" onClick={() => warn("")}>
          {error} ×
        </button>
      )}
      <section className="calendar">
        <FullCalendar
          plugins={[grid, time, interaction]}
          initialView="timeGridWeek"
          headerToolbar={{
            left: "prev,next today",
            center: "title",
            right: "dayGridMonth,timeGridWeek,timeGridDay",
          }}
          firstDay={1}
          nowIndicator
          height="max(560px, calc(100vh - 240px))"
          scrollTime="08:00:00"
          allDaySlot={false}
          slotDuration="00:30"
          snapDuration="00:15"
          editable
          selectable
          selectOverlap={false}
          eventOverlap={false}
          selectMinDistance={3}
          events={events}
          dateClick={(a) =>
            open(blockAt(s.blocks, a.allDay ? +addHours(a.date, 9) : +a.date))
          }
          select={(a) => {
            a.view.calendar.unselect();
            if (!a.allDay) open(newBlock(+a.start, +a.end));
          }}
          eventClick={(a) => open(s.blocks.find((b) => b.id === a.event.id)!)}
          // FullCalendar gives us a rollback function for invalid moves.
          eventChange={(a) => {
            const old = s.blocks.find((b) => b.id === a.event.id)!;
            const b = { ...old, start: +a.event.start!, end: +a.event.end! };
            if (
              duration(b) < Math.min(15, duration(old)) ||
              duration(b) > 480 ||
              b.logged > duration(b) ||
              s.blocks.some((other) => overlaps(other, b))
            ) {
              a.revert();
              warn("Use a free 15 min to 8 hour slot that fits logged time.");
              return;
            }
            if (duration(old) !== duration(b))
              b.parts =
                old.parts.length === 1
                  ? [{ id: old.parts[0].id, minutes: duration(b) }]
                  : plan(s, b);
            warn("");
            update({ blocks: s.blocks.map((x) => (x.id === b.id ? b : x)) });
          }}
        />
      </section>
    </>
  );
});
export function Session({
  original,
  close,
  study,
}: {
  original: Block;
  close: () => void;
  study: (id: number) => void;
}) {
  const s = useStudy();
  const exists = s.blocks.some((b) => b.id === original.id);
  const [draft, set] = useState(original);
  const [choice, choose] = useState(
    original.parts.length === 1 ? original.parts[0].id : 0,
  );
  const [remove, confirm] = useState(false);
  const minutes = duration(draft);
  // Keep an existing plan when only the date or logged time changes.
  const parts = choice
    ? [{ id: choice, minutes }]
    : draft.parts.length && minutes === duration(original)
      ? draft.parts
      : plan(s, draft);
  const b = { ...draft, parts };
  const error =
    !Number.isFinite(minutes) ||
    // Timed study can leave a shorter block, which stays editable.
    minutes < Math.min(15, duration(original)) ||
    minutes > 480
      ? "Choose 15 minutes to 8 hours."
      : s.blocks.some((other) => overlaps(other, b))
        ? "This overlaps another session."
        : b.logged > minutes || b.logged < 0 || !Number.isInteger(b.logged)
          ? "Check your logged minutes."
          : "";
  function save() {
    const change = { blocks: [...s.blocks.filter((x) => x.id !== b.id), b] };
    if (b.logged > original.logged) studied(change);
    else update(change);
    close();
  }
  return (
    <Dialog title={exists ? "Study session" : "New session"} close={close}>
      <div className="row">
        <label>
          Starts
          <input
            type="datetime-local"
            value={format(b.start, "yyyy-MM-dd'T'HH:mm")}
            onChange={(e) => {
              const start = +new Date(e.target.value);
              if (start) set({ ...b, start, end: +addMinutes(start, minutes) });
            }}
          />
        </label>
        <label>
          Minutes
          <input
            type="number"
            min="15"
            max="480"
            step="15"
            value={minutes || ""}
            onChange={(e) =>
              set({ ...draft, end: b.start + Number(e.target.value) * 60000 })
            }
          />
        </label>
      </div>
      <label>
        Study plan
        <select
          value={choice}
          onChange={(e) => {
            choose(+e.target.value);
            set({ ...draft, parts: [] });
          }}
        >
          <option value={0}>Auto · next unfinished lessons</option>
          {lessons.map((l) => (
            <option key={l.id} value={l.id}>
              {l.id}. {l.title}
            </option>
          ))}
        </select>
      </label>
      <div className="parts">
        {parts.map((p, i) => (
          <button
            className="line"
            key={i}
            disabled={!!error}
            onClick={() => {
              save();
              study(p.id);
            }}
          >
            {lesson(p.id).title}
            <small>{p.minutes} min</small>
            <ArrowUpRight />
          </button>
        ))}
      </div>
      <label>
        Minutes studied
        <input
          type="number"
          value={draft.logged || ""}
          placeholder="0"
          min={0}
          max={minutes}
          onChange={(e) => set({ ...draft, logged: +e.target.value })}
        />
      </label>
      <button
        className="text"
        onClick={() => set({ ...draft, logged: minutes })}
      >
        Log full session
      </button>
      {error && <p role="alert">{error}</p>}
      <div className="row spread">
        {exists ? (
          <button
            onClick={() => {
              if (!remove) return confirm(true);
              update({ blocks: s.blocks.filter((x) => x.id !== b.id) });
              close();
            }}
          >
            <Trash2 />
            {remove ? "Confirm delete" : "Delete"}
          </button>
        ) : (
          <span />
        )}
        <button className="primary" disabled={!!error} onClick={save}>
          Save session
        </button>
      </div>
    </Dialog>
  );
}
