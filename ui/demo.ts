import { addDays, set, startOfDay } from "date-fns";
import { bank, domains } from "./bank";
import { cards, grade } from "./cards";
import { lessons } from "./course";
import {
  day,
  initial,
  type Answer,
  type Block,
  type Card,
  type Entry,
  type Study,
} from "./model";

// Days ago on which each finished lesson was studied, starting with lesson 1.
// The last six are in a row, which makes the current streak.
const studied = [
  38, 36, 33, 31, 29, 26, 24, 22, 19, 17, 15, 12, 10, 8, 6, 5, 4, 3, 2, 1,
];
// Hours the calendar shows without scrolling on most screens.
const times = [
  [16, 0],
  [12, 15],
  [8, 0],
  [15, 30],
];
const starred = [4, 9];
const missedCheckpoints: Record<number, number> = { 5: 1, 9: 1, 12: 2 };
const notes: Record<number, string> = {
  1: `Rent computing power, storage and networking when you need it, then give it back.

## In my own words

- Scaling *out* adds servers. Scaling *up* makes one server bigger.
- Elasticity also means shrinking again when demand drops.

Worked example: 4 servers for 2 busy hours and 1 for the other 22 is **30 server-hours**, not 96.

- [x] Explain it without notes
- [ ] Name one cost risk (forgetting to turn things off)`,
  4: `How IAM decides a request:

1. Everything starts **denied**.
2. An applicable *allow* can grant access.
3. An explicit *deny* always wins.

Read one folder and nothing else:

\`\`\`json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::study-example/notes/*"
    }
  ]
}
\`\`\`

Listing the bucket is separate: \`s3:ListBucket\` on the bucket ARN, without \`/*\`.`,
  5: `A role is borrowed for a while, not owned.

- **Trust policy:** who may assume the role.
- **Permissions policy:** what the session may do.

A Lambda function gets temporary credentials from its execution role, so no access keys belong in the code.

> Function runs but cannot read the table? Check the allowed action and the table ARN.`,
  8: `What makes a subnet public is its route.

- A subnet lives in **one** Availability Zone.
- A subnet is *public* when its route table sends \`0.0.0.0/0\` to an internet gateway.
- An instance there still needs a public address and a rule that allows the traffic.
- A NAT gateway lets private instances start connections outward. It costs money.

A \`/24\` has 256 addresses. AWS reserves 5, leaving **251**.`,
  9: `Security groups are stateful, allow rules only, attached to network interfaces.

| Tier | Port | From           |
| ---- | ---- | -------------- |
| Web  | 443  | \`0.0.0.0/0\`    |
| DB   | 5432 | web tier group |

Both ports are TCP. Network ACLs differ: they are *stateless*, apply to a subnet and can also deny.`,
  12: `Write the most common query first, then pick the keys.

- Partition key: \`learner-42\`
- Sort key: \`2026-01-15T09:00:00Z#a1\` (the suffix allows two entries in one second)

**Query** reads one partition key. **Scan** reads the whole table.`,
  13: `A handler takes an event and a context.

\`\`\`python
def handler(event, context):
    name = event.get("name") or "friend"
    return {"greeting": "Hi " + name}
\`\`\`

- \`handler({}, None)\` returns the fallback, \`Hi friend\`.
- Keep durable data outside the function. A later call may run in a new environment.`,
  15: `A client that loses the response will send the request again.

1. The client picks a request ID and reuses it on every retry.
2. Save the result under that ID with a **conditional write** (\`attribute_not_exists\`).
3. On a repeat, return the saved result.

Checking first and inserting afterwards can race.`,
};
// Quiz scores that improve over the weeks: days ago, mode, right, total.
const scores: [number, string, number, number][] = [
  [31, "Quick 10", 5, 10],
  [26, domains[0].name, 6, 10],
  [22, "Quick 10", 6, 10],
  [17, domains[1].name, 7, 10],
  [12, "Mock exam", 42, 65],
  [8, "Quick 10", 8, 10],
  [5, "Mock exam", 48, 65],
  [2, domains[2].name, 8, 10],
  [1, "Quick 10", 9, 10],
];
// Flashcard schedules: the step reached and how many days ago it was graded.
// A third of them are due again today.
const reviews = [
  [2, 3],
  [3, 4],
  [4, 8],
  [1, 1],
  [3, 2],
  [5, 12],
];

// The workspace a visitor sees first, with dates placed around now.
export function sample(now: number): Study {
  const today = startOfDay(now);
  const at = (ago: number, hours: number, minutes = 0) =>
    +set(addDays(today, -ago), { hours, minutes });
  const blocks: Block[] = [];
  // A negative "ago" is a day still to come.
  function book(
    ago: number,
    [hours, minutes]: number[],
    lesson: number,
    length: number,
    logged = 0,
  ) {
    const start = at(ago, hours, minutes);
    const end = start + length * 60000;
    const parts = [{ id: lesson, minutes: length }];
    blocks.push({
      id: "demo-" + (blocks.length + 1),
      start,
      end,
      parts,
      logged,
    });
    return end;
  }

  const entries: Record<number, Entry> = {};
  const active: Record<string, number> = {};
  studied.forEach((ago, i) => {
    const { id, minutes, correct } = lessons[i];
    const end = book(ago, times[i % times.length], id, minutes, minutes);
    entries[id] = {
      read: true,
      practice: true,
      answer: correct,
      done: end - 5 * 60000,
      note: notes[id],
      star: starred.includes(id),
      wrong: missedCheckpoints[id],
    };
    active[day(end)] = 1;
  });
  const next = lessons[studied.length].id;
  entries[next] = { read: true };

  // One session that was cut short, to show partly logged time.
  book(9, [10, 0], 8, 60, 25);
  // Today always has a session, whatever the hour. After nine there is also a
  // short review of the last lesson behind it.
  if (now >= at(0, 9)) {
    book(0, [8, 0], next - 1, 30, 30);
    active[day(now)] = 1;
  }
  book(0, [16, 0], next, 45, now >= at(0, 16, 45) ? 45 : 0);
  book(-1, [12, 15], next + 1, 60);
  book(-3, [15, 30], next + 2, 75);
  book(-5, [10, 0], next + 3, 60);
  book(-8, [12, 15], next + 4, 90);
  book(-10, [16, 0], next + 5, 90);

  // Questions from finished lessons, plus those met in the last mock exam.
  const answers: Record<string, Answer> = {};
  bank.forEach((q, i) => {
    const lesson = entries[q.lesson]?.done;
    if (!lesson && i % 3) return;
    const n = Object.keys(answers).length;
    const ok = n % 7 !== 3;
    answers[q.id] = {
      ok,
      at: lesson || at(5, 19, 15),
      misses: ok && n % 11 ? 0 : 1,
    };
  });

  const deck: Record<string, Card> = {};
  cards.slice(0, 36).forEach((card, i) => {
    const [step, ago] = reviews[i % reviews.length];
    const before = { step: step - 1, first: day(at(24, 12)), due: "", at: 0 };
    deck[card.id] = grade(before, "good", at(ago, 19, 30));
  });

  return {
    ...initial,
    entries,
    blocks,
    goal: 5,
    answers,
    cards: deck,
    results: scores.map(([ago, mode, right, total]) => ({
      at: at(ago, 19, 15),
      mode,
      right,
      total,
    })),
    active,
    quiz: null,
    timer: null,
  };
}
