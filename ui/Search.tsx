import { useState } from "react";
import { lessons, weeks } from "./course";
import { mixups, services } from "./services";
import { labs } from "./Labs";
import { go, pages } from "./nav";
import { useStudy } from "./store";
import { Dialog } from "./parts";

type Hit = { kind: string; title: string; note: string; open: () => void };
export function Search({ close }: { close: () => void }) {
  const { entries } = useStudy();
  const [text, type] = useState("");
  const [at, move] = useState(0);
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const all: (Hit & { body: string })[] = [
    ...pages.map((p) => ({
      kind: "Page",
      title: p[0].toUpperCase() + p.slice(1),
      note: "",
      body: "",
      open: () => go(p),
    })),
    ...lessons.map((l) => ({
      kind: "Lesson " + l.id,
      title: l.title,
      note: weeks[l.week],
      body: l.body + " " + l.task,
      open: () => go("lesson", l.id),
    })),
    ...services.map((s) => ({
      kind: "Service",
      title: s.name,
      note: s.what,
      body: s.when,
      open: () => go("services", s.short),
    })),
    ...mixups.map(([title, body]) => ({
      kind: "Compare",
      title,
      note: "",
      body,
      open: () => go("services", title),
    })),
    ...labs.map(([id, title]) => ({
      kind: "Lab",
      title,
      note: "",
      body: "",
      open: () => go("labs", id),
    })),
    ...lessons
      .filter((l) => entries[l.id]?.note)
      .map((l) => ({
        kind: "Your note",
        title: l.title,
        note: entries[l.id].note!.slice(0, 80),
        body: entries[l.id].note!,
        open: () => go("notebook", l.id),
      })),
  ];
  const has = (value: string) =>
    words.every((w) => value.toLowerCase().includes(w));
  const hits = words.length
    ? all
        .filter((h) => has([h.title, h.note, h.body, h.kind].join(" ")))
        .sort((a, b) => Number(has(b.title)) - Number(has(a.title)))
        .slice(0, 9)
    : all.slice(0, pages.length);
  const active = Math.min(at, hits.length - 1);
  const open = (h?: Hit) => {
    if (!h) return;
    close();
    h.open();
  };
  return (
    <Dialog title="Search" close={close} className="finder">
      <input
        type="search"
        aria-label="Search everything"
        placeholder="Lessons, services, labs and your notes"
        role="combobox"
        aria-expanded="true"
        aria-controls="hits"
        aria-activedescendant={hits.length ? "hit" + active : undefined}
        value={text}
        onChange={(e) => {
          type(e.target.value);
          move(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            const step = e.key === "ArrowDown" ? 1 : -1;
            move((active + step + hits.length) % Math.max(1, hits.length));
          }
          if (e.key === "Enter") {
            e.preventDefault();
            open(hits[active]);
          }
        }}
      />
      <div id="hits" role="listbox" aria-label="Results">
        {hits.map((h, i) => (
          <button
            key={h.kind + h.title}
            id={"hit" + i}
            role="option"
            aria-selected={i === active}
            tabIndex={-1}
            className={i === active ? "selected" : ""}
            onMouseMove={() => i !== active && move(i)}
            onClick={() => open(h)}
          >
            <span>
              {h.title}
              {h.note && <small>{h.note}</small>}
            </span>
            <small className="push">{h.kind}</small>
          </button>
        ))}
      </div>
      {!hits.length && <p>Nothing matches. Try fewer words.</p>}
    </Dialog>
  );
}
