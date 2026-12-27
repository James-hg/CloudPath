import { format, startOfWeek, addDays } from "date-fns";
import { ChevronRight } from "lucide-react";
import { day, plural } from "./model";
import { useStudy } from "./store";
import { go } from "./nav";

export function Goal({ now, link }: { now: number; link?: boolean }) {
  const s = useStudy();
  const monday = startOfWeek(now, { weekStartsOn: 1 });
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const logged = (d: Date) =>
    s.blocks
      .filter((b) => day(b.start) === day(+d))
      .reduce((sum, b) => sum + b.logged, 0);
  const minutes = days.reduce((sum, d) => sum + logged(d), 0);
  const most = Math.max(60, ...days.map(logged));
  return (
    <section>
      <div className="row spread">
        <h2>Weekly goal</h2>
        {link ? (
          <button className="text" onClick={() => go("progress")}>
            {s.goal}h goal <ChevronRight />
          </button>
        ) : (
          <small>{s.goal}h goal</small>
        )}
      </div>
      <div className="hours">
        <strong>
          {Math.floor(minutes / 60)}h {minutes % 60}m
        </strong>{" "}
        studied
      </div>
      <div className="days">
        {days.map((d) => (
          <div
            key={+d}
            role="img"
            aria-label={format(d, "EEEE") + ": " + plural(logged(d), "minute")}
            title={plural(logged(d), "minute")}
            className={day(+d) === day(now) ? "today" : ""}
          >
            <div className="bar">
              <i style={{ height: (logged(d) / most) * 100 + "%" }} />
            </div>
            {format(d, "EEEEE")}
          </div>
        ))}
      </div>
      <small>
        {minutes >= s.goal * 60
          ? "Goal reached!"
          : s.goal * 60 - minutes + " min left this week"}
      </small>
    </section>
  );
}
