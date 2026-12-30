import { useState } from "react";
import { Check, Plus, Shuffle, Trash2, X } from "lucide-react";
import {
  availability,
  contains,
  evaluate,
  hops,
  monthly,
  network,
  reach,
  subnets,
  type Hop,
  type Tier,
  type Usage,
} from "./sim";
import { Tabs } from "./parts";
import { WEB } from "./backend";
import { go } from "./nav";

export const labs: [string, string][] = [
  ["", "IAM policy"],
  ["connection", "Broken connection"],
  ["subnets", "Subnets"],
  ["uptime", "Uptime"],
  ["cost", "Cost"],
];
export function Labs({ detail }: { detail: string }) {
  const active = labs.some(([id]) => id === detail) ? detail : "";
  return (
    <>
      <p>
        Experiment without an AWS account. These are simplified models that run{" "}
        {WEB ? "in your browser" : "on this Mac"}, so nothing here can create a
        charge.
      </p>
      <Tabs items={labs} active={active} pick={(id) => go("labs", id)} />
      {active === "" && <Policy />}
      {active === "connection" && <Connection />}
      {active === "subnets" && <Subnets />}
      {active === "uptime" && <Uptime />}
      {active === "cost" && <Cost />}
    </>
  );
}
function attempt<T>(fn: () => T): { value?: T; error?: string } {
  try {
    return { value: fn() };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

const bucket = "arn:aws:s3:::study-example";
const read = {
  Effect: "Allow",
  Action: "s3:GetObject",
  Resource: bucket + "/notes/*",
};
const examples: {
  name: string;
  goal: string;
  statements: object[];
  action: string;
  resource: string;
}[] = [
  {
    name: "Read one folder",
    goal: "This allows reading notes. Change the action to s3:DeleteObject and predict the result first.",
    statements: [read],
    action: "s3:GetObject",
    resource: bucket + "/notes/week1.md",
  },
  {
    name: "Why can't it list?",
    goal: "Reading works but listing fails. Add a statement that allows s3:ListBucket on the bucket itself, without /*.",
    statements: [read],
    action: "s3:ListBucket",
    resource: bucket,
  },
  {
    name: "Allow meets deny",
    goal: "Both statements match this request. Predict which wins, then remove the deny.",
    statements: [
      { Effect: "Allow", Action: "s3:*", Resource: "*" },
      {
        Effect: "Deny",
        Action: "s3:DeleteObject",
        Resource: bucket + "/exams/*",
      },
    ],
    action: "s3:DeleteObject",
    resource: bucket + "/exams/final.pdf",
  },
  {
    name: "Too much access",
    goal: "A reader function can delete the table. Rewrite the policy so that only GetItem and Query on this table work.",
    statements: [{ Effect: "Allow", Action: "dynamodb:*", Resource: "*" }],
    action: "dynamodb:DeleteTable",
    resource: "arn:aws:dynamodb:us-west-2:111122223333:table/Notes",
  },
];
const show = (statements: object[]) =>
  JSON.stringify({ Version: "2012-10-17", Statement: statements }, null, 2);
function Policy() {
  const [at, pick] = useState(0);
  const [text, write] = useState(show(examples[0].statements));
  const [action, act] = useState(examples[0].action);
  const [resource, on] = useState(examples[0].resource);
  const { value, error } = attempt(() =>
    evaluate(text, action.trim(), resource.trim()),
  );
  return (
    <div className="columns">
      <section>
        <h2>Policy</h2>
        <div className="chips">
          {examples.map((e, i) => (
            <button
              key={e.name}
              aria-current={at === i ? "true" : undefined}
              onClick={() => {
                pick(i);
                write(show(e.statements));
                act(e.action);
                on(e.resource);
              }}
            >
              {e.name}
            </button>
          ))}
        </div>
        <p>{examples[at].goal}</p>
        <textarea
          className="code"
          aria-label="Policy JSON"
          spellCheck={false}
          value={text}
          onChange={(e) => write(e.target.value)}
        />
      </section>
      <section>
        <h2>Request</h2>
        <label>
          Action
          <input
            className="code"
            spellCheck={false}
            value={action}
            onChange={(e) => act(e.target.value)}
          />
        </label>
        <label>
          Resource
          <input
            className="code"
            spellCheck={false}
            value={resource}
            onChange={(e) => on(e.target.value)}
          />
        </label>
        {error ? (
          <p role="alert">{error}</p>
        ) : (
          <div
            className={"verdict " + (value!.allowed ? "yes" : "no")}
            role="status"
          >
            <b>
              {value!.allowed ? <Check /> : <X />}
              {value!.allowed ? "Allowed" : "Denied"}
            </b>
            {value!.why}
            {value!.matches.some((m) => m.condition) && (
              <small>
                A matching statement has a Condition. This lab assumes it is
                met.
              </small>
            )}
          </div>
        )}
        <p>
          AWS also checks resource policies, permissions boundaries and
          organization policies. This lab covers one identity policy.
        </p>
      </section>
    </div>
  );
}

function Connection() {
  const [broken, set] = useState<Hop[]>([]);
  const [mystery, hide] = useState<Hop | null>(null);
  const [guess, answer] = useState<Hop | null>(null);
  const fault = reach(mystery ? [mystery] : broken);
  function surprise() {
    const others = hops.filter((h) => h.id !== mystery);
    hide(others[Math.floor(Math.random() * others.length)].id);
    answer(null);
  }
  return (
    <div className="columns">
      <section>
        <div className="row spread">
          <h2>{mystery ? "Find the fault" : "A browser opens your site"}</h2>
          <button className="outline" onClick={surprise}>
            <Shuffle /> {mystery ? "Another fault" : "Mystery fault"}
          </button>
        </div>
        <p>
          {mystery
            ? "One thing is wrong. Read the evidence, then choose the cause."
            : "Turn off one requirement at a time and predict what the visitor sees."}
        </p>
        {hops.map((h, i) =>
          mystery ? (
            <button
              key={h.id}
              className={
                "answer" +
                (guess === h.id
                  ? h.id === mystery
                    ? " correct"
                    : " wrong"
                  : "")
              }
              disabled={guess === mystery}
              onClick={() => answer(h.id)}
            >
              <span className="number">{i + 1}</span>
              Missing: {h.name.toLowerCase().replace("ipv4", "IPv4")}
            </button>
          ) : (
            <label key={h.id} className="row hop">
              <input
                type="checkbox"
                checked={!broken.includes(h.id)}
                onChange={() =>
                  set(
                    broken.includes(h.id)
                      ? broken.filter((b) => b !== h.id)
                      : [...broken, h.id],
                  )
                }
              />
              {h.name}
            </label>
          ),
        )}
        {mystery && (
          <button
            className="text"
            onClick={() => {
              hide(null);
              answer(null);
            }}
          >
            Back to the switches
          </button>
        )}
      </section>
      <section>
        <h2>What the visitor sees</h2>
        <div className={"verdict " + (fault ? "no" : "yes")} role="status">
          <b>
            {fault ? <X /> : <Check />}
            {!fault
              ? "The page loads"
              : fault.symptom === "refused"
                ? "Connection refused"
                : "Connection timed out"}
          </b>
          {!fault
            ? "Every hop allows the request and its reply."
            : fault.symptom === "refused"
              ? "The error appears immediately."
              : "The browser waits, then gives up."}
        </div>
        {fault && (
          <>
            <h3>Evidence</h3>
            <p>{fault.clue}</p>
          </>
        )}
        {fault && (!mystery || guess === mystery) && (
          <>
            <h3>{mystery ? "Correct" : "Why"}</h3>
            <p>{fault.fix}</p>
          </>
        )}
        {mystery && guess && guess !== mystery && (
          <p role="alert">Not that one. Compare the evidence again.</p>
        )}
        <p className="hint">
          Security groups are stateful, so the reply needs no outbound rule
          there. Network ACLs are stateless and check it separately.
        </p>
      </section>
    </div>
  );
}

function Subnets() {
  const [vpc, range] = useState("10.0.0.0/16");
  const [prefix, size] = useState(24);
  const [ip, find] = useState("10.0.1.25");
  const { value, error } = attempt(() => subnets(vpc, prefix));
  const inside = attempt(() => {
    const n = network(vpc);
    if (!contains(vpc, ip)) return "is outside this VPC.";
    const width = 2 ** (32 - prefix);
    const at = ip.split(".").reduce((t, p) => t * 256 + Number(p), 0);
    const offset = (at - n.start) % width;
    return (
      `is in subnet ${Math.floor((at - n.start) / width) + 1} of ${n.size / width}.` +
      (offset < 4 || offset === width - 1 ? " AWS reserves this one." : "")
    );
  });
  return (
    <div className="columns">
      <section>
        <h2>Divide a VPC</h2>
        <div className="row">
          <label>
            VPC range (CIDR)
            <input
              className="code"
              value={vpc}
              onChange={(e) => range(e.target.value)}
            />
          </label>
          <label>
            Subnet size
            <select value={prefix} onChange={(e) => size(+e.target.value)}>
              {Array.from({ length: 13 }, (_, i) => i + 16).map((n) => (
                <option key={n} value={n}>
                  /{n} · {(2 ** (32 - n)).toLocaleString()} addresses
                </option>
              ))}
            </select>
          </label>
        </div>
        {error ? (
          <p role="alert">{error}</p>
        ) : (
          <>
            <p>
              <b>{value!.count.toLocaleString()}</b> subnet
              {value!.count === 1 ? "" : "s"} with{" "}
              <b>{value!.usable.toLocaleString()}</b> usable addresses each.
              Place them in different Availability Zones for resilience.
            </p>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Subnet</th>
                    <th>First usable</th>
                    <th>Last usable</th>
                  </tr>
                </thead>
                <tbody>
                  {value!.list.map((s) => (
                    <tr key={s.cidr}>
                      <td>{s.cidr}</td>
                      <td>{s.first}</td>
                      <td>{s.last}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {value!.count > value!.list.length && (
              <small>
                and {(value!.count - value!.list.length).toLocaleString()} more
              </small>
            )}
          </>
        )}
      </section>
      <section>
        <h2>Locate an address</h2>
        <label>
          IP address
          <input
            className="code"
            value={ip}
            onChange={(e) => find(e.target.value)}
          />
        </label>
        {error ? null : inside.error ? (
          <p role="alert">{inside.error}</p>
        ) : (
          <p role="status">
            <b>{ip}</b> {inside.value}
          </p>
        )}
        <p className="hint">
          The number after the slash counts fixed bits. Each step up halves the
          range. AWS keeps five addresses in every subnet: the first four and
          the last.
        </p>
      </section>
    </div>
  );
}

const downtime = (minutes: number) =>
  minutes >= 90
    ? (minutes / 60).toFixed(1) + " hours"
    : minutes >= 1
      ? minutes.toFixed(1) + " minutes"
      : (minutes * 60).toFixed(1) + " seconds";
function Uptime() {
  const [tiers, set] = useState<Tier[]>([
    { name: "Web server", percent: 99, copies: 1 },
    { name: "Database", percent: 99.9, copies: 1 },
  ]);
  const change = (i: number, patch: Partial<Tier>) =>
    set(tiers.map((t, n) => (n === i ? { ...t, ...patch } : t)));
  const valid = tiers.every(
    (t) => t.percent >= 0 && t.percent <= 100 && t.copies >= 1,
  );
  const result = availability(tiers);
  const weakest = [...tiers].sort(
    (a, b) => availability([a]).percent - availability([b]).percent,
  )[0];
  return (
    <div className="columns">
      <section>
        <h2>Every part must work</h2>
        <p>
          A request passes through each part below. Add a second web server and
          see what still limits you.
        </p>
        {tiers.map((t, i) => (
          <div className="row tier" key={i}>
            <label>
              Part
              <input
                value={t.name}
                onChange={(e) => change(i, { name: e.target.value })}
              />
            </label>
            <label>
              Available %
              <input
                type="number"
                min={0}
                max={100}
                step={0.1}
                value={t.percent}
                onChange={(e) => change(i, { percent: +e.target.value })}
              />
            </label>
            <label>
              Copies
              <input
                type="number"
                min={1}
                max={6}
                value={t.copies}
                onChange={(e) =>
                  change(i, {
                    copies: Math.min(6, Math.floor(+e.target.value)),
                  })
                }
              />
            </label>
            <button
              aria-label={"Remove " + t.name}
              disabled={tiers.length === 1}
              onClick={() => set(tiers.filter((_, n) => n !== i))}
            >
              <Trash2 />
            </button>
          </div>
        ))}
        <button
          className="outline"
          disabled={tiers.length >= 6}
          onClick={() =>
            set([...tiers, { name: "New part", percent: 99.9, copies: 1 }])
          }
        >
          <Plus /> Add part
        </button>
      </section>
      <section>
        <h2>Whole system</h2>
        {valid ? (
          <>
            <div className="hours">
              <strong>{result.percent.toFixed(3)}%</strong> available
            </div>
            <p>
              About <b>{downtime(result.minutes)}</b> of downtime in a 30-day
              month. The weakest part is <b>{weakest.name || "unnamed"}</b>.
            </p>
          </>
        ) : (
          <p role="alert">Use 0 to 100 percent and at least one copy.</p>
        )}
        <p className="hint">
          Parts in a chain multiply, so the total is never better than the
          weakest. Copies help only if they fail independently, for example in
          different zones, and if one copy can carry the load.
        </p>
      </section>
    </div>
  );
}

const usd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD" });
const fields: [keyof Usage, string, number][] = [
  ["servers", "Servers", 1],
  ["hours", "Hours each per month", 10],
  ["rate", "$ per server-hour", 0.01],
  ["storage", "Stored GB", 10],
  ["storageRate", "$ per GB-month", 0.01],
  ["transfer", "GB sent to the internet", 10],
  ["transferRate", "$ per GB sent", 0.01],
  ["discount", "Commitment discount %", 5],
];
function Cost() {
  const [usage, set] = useState<Usage>({
    servers: 1,
    hours: 100,
    rate: 0.02,
    storage: 10,
    storageRate: 0.1,
    transfer: 0,
    transferRate: 0.09,
    discount: 40,
  });
  const valid =
    Object.values(usage).every((n) => Number.isFinite(n) && n >= 0) &&
    usage.discount <= 100 &&
    usage.hours <= 744;
  const m = monthly(usage);
  const rows: [string, number][] = [
    ["Compute", m.compute],
    ["Storage", m.storage],
    ["Data out", m.transfer],
  ];
  return (
    <div className="columns">
      <section>
        <h2>Monthly estimate</h2>
        <p>
          These start as the made-up rates from lesson 6. Replace them with
          current prices for your Region to estimate something real.
        </p>
        <div className="fields">
          {fields.map(([key, name, step]) => (
            <label key={key}>
              {name}
              <input
                type="number"
                min={0}
                step={step}
                value={usage[key]}
                onChange={(e) => set({ ...usage, [key]: +e.target.value })}
              />
            </label>
          ))}
        </div>
      </section>
      <section>
        <h2>Result</h2>
        {valid ? (
          <>
            <div className="hours">
              <strong>{usd(m.total)}</strong> on demand
            </div>
            <table>
              <tbody>
                {rows.map(([name, n]) => (
                  <tr key={name}>
                    <th>{name}</th>
                    <td>{usd(n)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p>
              {m.compute > m.committed ? "Committing" : "Paying on demand"} is
              cheaper for this compute. A commitment costs {usd(m.committed)} a
              month whether or not you use it, and wins above{" "}
              <b>{Math.round(m.breakEven)} hours</b> per server each month.
            </p>
            <p>
              Stop every server and {usd(m.storage)} of storage still remains.
            </p>
          </>
        ) : (
          <p role="alert">
            Use zero or more for each value, up to 744 hours and a 100%
            discount.
          </p>
        )}
      </section>
    </div>
  );
}
