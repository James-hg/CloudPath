import { useState } from "react";
import { categories, mixups, renamed, services } from "./services";
import { Ext, Tabs } from "./parts";

export function Services({ detail }: { detail: string }) {
  const [search, find] = useState(detail);
  const [group, pick] = useState("");
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const has = (text: string) =>
    words.every((w) => text.toLowerCase().includes(w));
  const list = services
    .filter(
      (s) =>
        (!group || s.category === group) &&
        has([s.name, s.what, s.when, s.category, renamed[s.name]].join(" ")),
    )
    .sort(
      (a, b) =>
        // Name matches first, so "S3" leads with S3 and not its neighbors.
        Number(has(b.name)) - Number(has(a.name)) ||
        (search ? a.short.localeCompare(b.short) : 0),
    );
  const pairs = group ? [] : mixups.filter((m) => has(m.join(" ")));
  return (
    <>
      <p>
        The {services.length} services in the Cloud Practitioner exam guide,
        with when to choose each one. Works offline.
      </p>
      <input
        type="search"
        aria-label="Search services"
        placeholder="Search by name or need, such as queue or audit"
        value={search}
        onChange={(e) => find(e.target.value)}
      />
      <Tabs
        items={[
          ["", "All"],
          ...categories.map((c) => [c, c] as [string, string]),
        ]}
        active={group}
        pick={pick}
      />
      <div className="cards">
        {list.map((s) => (
          <section key={s.name}>
            <small>{s.category}</small>
            <h2>{s.name}</h2>
            <p>{s.what}</p>
            <p className="when">
              <b>When:</b> {s.when}
            </p>
            {renamed[s.name] && <small>{renamed[s.name]}</small>}
            <Ext href={s.url}>AWS page</Ext>
          </section>
        ))}
      </div>
      {!list.length && !pairs.length && (
        <section>
          <p>No service matches. Try a shorter word.</p>
        </section>
      )}
      {pairs.length > 0 && (
        <section>
          <h2>Easy to mix up</h2>
          {pairs.map(([title, text]) => (
            <div key={title} className="pair">
              <b>{title}</b>
              <p>{text}</p>
            </div>
          ))}
        </section>
      )}
    </>
  );
}
