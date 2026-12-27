// Drives the packaged app in Chrome. Run "npm run package" first.
// Every group has its own service, port and temporary folder, so your real
// workspace in Application Support is never opened.
import { spawn } from "node:child_process";
import { mkdtemp, mkdir, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { chromium } from "playwright";

const HOUR = 3600000;
const LESSONS = 48;
const failures = [];
// Nothing here should take this long. Stop instead of hanging.
setTimeout(() => {
  console.log("\nTimed out\n" + failures.join("\n"));
  process.exit(1);
}, 100000).unref();
const only = process.argv[2];
const children = new Set();
function track(child) {
  children.add(child);
  child.once("exit", () => children.delete(child));
  return child;
}
process.on("exit", () => children.forEach((child) => child.kill()));
async function group(name, port, run) {
  if (only && !name.includes(only)) return;
  const folder = await mkdtemp(join(tmpdir(), "cloudpath-e2e-"));
  await mkdir(join(folder, "home", "Downloads"), { recursive: true });
  const base = "http://127.0.0.1:" + port;
  const start = () =>
    track(
      spawn(
        "java",
        [
          "-Duser.home=" + join(folder, "home"),
          "-jar",
          "target/cloudpath.jar",
          "--server.port=" + port,
          "--cloudpath.folder=" + join(folder, "data"),
        ],
        { stdio: "ignore" },
      ),
    );
  const ready = async () => {
    for (let i = 0; i < 150; i++) {
      if (
        await fetch(base + "/api/health").then(
          (r) => r.ok,
          () => false,
        )
      )
        return;
      await new Promise((r) => setTimeout(r, 100));
    }
    throw Error("The service did not start on port " + port);
  };
  let service = start();
  const browser = await chromium.launch({ channel: "chrome" });
  const pages = [];
  const app = {
    base,
    folder,
    async read() {
      return (await (await fetch(base + "/api/study")).json()).data;
    },
    async seed(data = {}) {
      const { revision } = await (await fetch(base + "/api/study")).json();
      const res = await fetch(base + "/api/study", {
        method: "PUT",
        headers: { "X-CloudPath": "1", "Content-Type": "application/json" },
        body: JSON.stringify({ revision, data: { schema: 1, ...data } }),
      });
      assert.ok(res.ok);
    },
    async open(path = "", { width = 1360, height = 890 } = {}) {
      const context = await browser.newContext({ viewport: { width, height } });
      const page = await context.newPage();
      page.setDefaultTimeout(5000);
      page.on("pageerror", (e) =>
        failures.push(name + ": page error: " + e.message),
      );
      await page.goto(base + "/#/" + path);
      await page.locator(".shell").waitFor();
      pages.push(page);
      return page;
    },
    async saved(check) {
      let last;
      for (let i = 0; i < 60; i++) {
        last = await app.read();
        // Before the first save, the parts that a check reads may not exist.
        try {
          if (check(last)) return last;
        } catch {}
        await new Promise((r) => setTimeout(r, 50));
      }
      assert.fail("Not saved: " + JSON.stringify(last).slice(0, 400));
    },
    async restart(while_down) {
      service.kill();
      await new Promise((r) => service.once("exit", r));
      await while_down();
      service = start();
      await ready();
    },
    async test(title, fn) {
      try {
        await fn();
        console.log("ok    " + name + ": " + title);
      } catch (e) {
        failures.push(name + ": " + title + "\n      " + e.message);
        console.log("FAIL  " + name + ": " + title);
      }
      while (pages.length) await pages.pop().context().close();
    },
  };
  try {
    await ready();
    await run(app);
  } catch (e) {
    failures.push(name + ": " + e.message);
  } finally {
    // Chrome sometimes takes a minute to report that it has quit. The pages are
    // closed by now, so do not hold up the results.
    await Promise.race([
      browser.close(),
      new Promise((r) => setTimeout(r, 5000)),
    ]);
    service.kill();
    await rm(folder, { recursive: true, force: true });
  }
}
const nav = (p, name) => p.locator(`aside nav button[title="${name}"]`).click();
const alert = (p) => p.locator("[role=alert]").first().innerText();
const hour = Math.floor(Date.now() / HOUR) * HOUR;
const block = (id, start, change = {}) => ({
  id,
  start,
  end: start + HOUR,
  logged: 0,
  parts: [{ id: 1, minutes: 60 }],
  ...change,
});

await Promise.all([
  group("lessons", 17851, async ({ test, seed, open, read, saved }) => {
    await test("every lesson opens and can be completed", async () => {
      await seed();
      const p = await open("lesson/1");
      for (let id = 1; id <= LESSONS; id++) {
        await p.getByText(`Lesson ${id} of ${LESSONS}`).waitFor();
        for (const box of await p.locator("input[type=checkbox]").all())
          await box.check();
        // Try each answer in turn until one is right, as a learner would.
        for (let i = 0; i < 3; i++) {
          await p.locator(".answer").nth(i).click();
          if (await p.locator(".answer.correct").count()) break;
        }
        await p.getByText("Complete lesson").click();
        await p.getByText("Reopen lesson").waitFor();
        if (id < LESSONS) await p.getByText("Next lesson").click();
      }
      const s = await saved((d) => d.entries[LESSONS]?.done);
      assert.equal(
        Object.values(s.entries).filter((e) => e.done).length,
        LESSONS,
      );
      await nav(p, "Overview");
      await p.getByText("Course complete").waitFor();
      await p.getByText(`${LESSONS} / ${LESSONS}`).waitFor();
    });
    await test("one wrong answer counts once and is explained", async () => {
      await seed();
      const p = await open("lesson/1");
      await p.getByText("All traffic is free").click();
      assert.ok(await p.getByText("All traffic is free").isDisabled());
      await p.getByText("Not that one").waitFor();
      await p.getByText("Capacity can grow and shrink with demand").click();
      await p.getByText("Elastic capacity follows the spike").waitFor();
      // The mouse still rests on the answer, which must stay highlighted.
      await p.waitForTimeout(300);
      assert.notEqual(
        await p
          .locator(".answer.correct")
          .evaluate((e) => getComputedStyle(e).backgroundColor),
        "rgba(0, 0, 0, 0)",
      );
      assert.equal(
        (await saved((d) => d.entries[1]?.answer?.startsWith("Cap"))).entries[1]
          .wrong,
        1,
      );
    });
    await test("retaking a checkpoint keeps the streak", async () => {
      await seed();
      const p = await open("lesson/1");
      for (const box of await p.locator("input[type=checkbox]").all())
        await box.check();
      await p.getByText("Capacity can grow and shrink with demand").click();
      await p.getByText("Complete lesson").click();
      await p.getByText("Retake checkpoint").click();
      await nav(p, "Overview");
      const stats = await p.locator(".stats").innerText();
      assert.match(stats, /0 \/ 48/);
      assert.match(stats, /1 day(?!s)/);
    });
    await test("reload and back keep your place", async () => {
      const p = await open("lesson/12");
      await nav(p, "Calendar");
      await p.reload();
      await p.locator("h1", { hasText: "Calendar" }).waitFor();
      await p.goBack();
      await p.getByText(`Lesson 12 of ${LESSONS}`).waitFor();
      for (const path of ["lesson/999", "lesson/abc", "nowhere", "%E0%A4%A"]) {
        await p.goto(p.url().split("#")[0] + "#/" + path);
        await p.locator("h1").first().waitFor();
      }
    });
    await test("external links open outside the app", async () => {
      const p = await open("lesson/1");
      for (const link of await p.locator("main a").all()) {
        assert.equal(await link.getAttribute("target"), "_blank");
        assert.match(await link.getAttribute("href"), /^https:/);
      }
    });
    await test("finishing the first 30 lessons leads to the exam topics", async () => {
      const entries = {};
      for (let id = 1; id <= 30; id++) entries[id] = { done: Date.now() };
      await seed({ entries });
      const p = await open("overview");
      await p.getByText("30 / 48").first().waitFor();
      await p.getByRole("button", { name: "Continue" }).first().click();
      await p.getByText("Lesson 31 of 48").waitFor();
      await p.getByText("Week 11 · Scaling & delivery").waitFor();
      await nav(p, "Roadmap");
      await p.locator(".trail button").last().click();
      await p.locator(".chapter .line").last().click();
      await p.getByText("Lesson 48 of 48").waitFor();
      assert.equal(await p.getByText("Next lesson").count(), 0);
      await seed();
    });
    await test("the roadmap reaches a lesson", async () => {
      const p = await open("roadmap");
      await p.locator(".trail button").nth(4).click();
      await p.locator(".chapter .line").nth(1).click();
      await p.getByText(`Lesson 14 of ${LESSONS}`).waitFor();
    });
  }),

  group("calendar", 17852, async ({ test, seed, open, read, saved }) => {
    const morning = new Date();
    morning.setHours(10, 0, 0, 0);
    await test("a taken hour moves the suggestion to the next free one", async () => {
      await seed({ blocks: [block("a", hour + HOUR)] });
      const p = await open("lesson/2");
      await p.getByText("Schedule lesson").click();
      assert.equal(await p.locator(".modal [role=alert]").count(), 0);
      await p.getByText("Save session").click();
      const s = await saved((d) => d.blocks.length === 2);
      assert.equal(s.blocks[1].start, hour + 2 * HOUR);
      assert.deepEqual(s.blocks[1].parts, [{ id: 2, minutes: 45 }]);
    });
    await test("drag, resize, log and delete a session", async () => {
      await seed({ blocks: [block("a", +morning)] });
      const p = await open("calendar");
      const event = p.locator(".fc-timegrid-event").first();
      const box = await event.boundingBox();
      await p.mouse.move(box.x + 20, box.y + 10);
      await p.mouse.down();
      await p.mouse.move(box.x + 20, box.y + 72, { steps: 12 });
      await p.mouse.up();
      await saved((d) => d.blocks[0].start === +morning + HOUR);
      await event.hover();
      const grip = await event.locator(".fc-event-resizer-end").boundingBox();
      await p.mouse.move(grip.x + 20, grip.y + 3);
      await p.mouse.down();
      await p.mouse.move(grip.x + 20, grip.y + 34, { steps: 12 });
      await p.mouse.up();
      const s = await saved((d) => d.blocks[0].end === +morning + 2.5 * HOUR);
      assert.equal(s.blocks[0].parts[0].minutes, 90);
      await event.click();
      await p.getByText("Log full session").click();
      await p.getByText("Save session").click();
      await saved((d) => d.blocks[0].logged === 90);
      await event.click();
      await p.getByText("Delete", { exact: true }).click();
      await p.getByText("Confirm delete").click();
      await saved((d) => d.blocks.length === 0);
    });
    await test("invalid minutes are refused", async () => {
      await seed();
      const p = await open("calendar");
      await p.getByText("New session").first().click();
      const [length, studied] = [
        p.getByLabel("Minutes", { exact: true }),
        p.getByLabel("Minutes studied"),
      ];
      for (const [field, value] of [
        [length, "5"],
        [length, "600"],
        [length, ""],
        [studied, "-4"],
        [studied, "12.5"],
        [studied, "90"],
      ]) {
        await length.fill("60");
        await studied.fill("");
        await field.fill(value);
        assert.ok(await p.getByText("Save session").isDisabled(), value);
      }
    });
    await test("dialogs hold focus and return it", async () => {
      const p = await open("calendar");
      const opener = p.locator("main .primary");
      await opener.focus();
      await p.keyboard.press("Enter");
      const inside = () =>
        p.evaluate(() => !!document.activeElement.closest("[role=dialog]"));
      for (let i = 0; i < 16; i++) {
        assert.ok(await inside());
        await p.keyboard.press("Tab");
      }
      await p.keyboard.press("Escape");
      assert.equal(await p.locator("[role=dialog]").count(), 0);
      assert.ok(await opener.evaluate((el) => el === document.activeElement));
    });
    await test("the timer logs study time beside a planned session", async () => {
      const now = Date.now();
      await seed({
        blocks: [block("plan", now - 20 * 60000, { end: now + 40 * 60000 })],
        timer: {
          id: 3,
          began: now - 30 * 60000,
          since: now - 30 * 60000,
          spent: 0,
        },
      });
      const p = await open("lesson/5");
      assert.ok(await p.getByText("Timer running").isDisabled());
      await p.getByLabel("Pause timer").click();
      await p.getByLabel("Resume timer").click();
      await p.getByLabel("Finish timer").click();
      assert.equal(await p.getByLabel("Minutes studied").inputValue(), "30");
      await p.getByText("Log time").click();
      const s = await saved((d) => !d.timer && d.blocks.length === 2);
      assert.equal(
        s.blocks.reduce((n, b) => n + b.logged, 0),
        30,
      );
      await p.getByText("Start timer").click();
      await p.locator(".pill").waitFor();
      await p.getByLabel("Finish timer").click();
      await p.getByText("Discard").click();
      await saved((d) => !d.timer && d.blocks.length === 2);
    });
    await test("a damaged session does not blank the app", async () => {
      await seed({ blocks: [block("a", hour, { parts: [] })] });
      const p = await open("overview");
      await p.getByText("Study session").first().waitFor();
      await nav(p, "Calendar");
      await p.locator(".fc-timegrid-event").first().click();
      await p.getByText("Save session").click();
      await saved((d) => d.blocks[0].parts.length > 0);
    });
    await test("many old sessions stay out of the overview", async () => {
      await seed({
        blocks: Array.from({ length: 40 }, (_, i) =>
          block("m" + i, hour - (i + 2) * 24 * HOUR, { logged: 50 }),
        ),
      });
      const p = await open();
      const list = p.locator("section", { hasText: "Unfinished sessions" });
      assert.equal(await list.locator(".line").count(), 5);
    });
  }),

  // Slow on purpose: it waits for the clock that redraws the app.
  group("clock", 17857, async ({ test, seed, open, saved }) => {
    const morning = new Date();
    morning.setHours(10, 0, 0, 0);
    await test("a drag survives the app clock", async () => {
      await seed({ blocks: [block("a", +morning)] });
      const p = await open("calendar");
      const box = await p.locator(".fc-timegrid-event").first().boundingBox();
      await p.mouse.move(box.x + 20, box.y + 10);
      await p.mouse.down();
      await p.mouse.move(box.x + 20, box.y + 40, { steps: 5 });
      await p.waitForTimeout(16000);
      await p.mouse.move(box.x + 20, box.y + 72, { steps: 5 });
      await p.mouse.up();
      await saved((d) => d.blocks[0].start === +morning + HOUR);
    });
  }),

  group("practice", 17853, async ({ test, seed, open, read, saved }) => {
    await test("a quick quiz scores, explains and saves", async () => {
      await seed();
      const p = await open("practice");
      await p.getByText("Quick 10").click();
      for (let i = 1; i <= 10; i++) {
        await p.getByText(`Quick 10 · ${i} of 10`).waitFor();
        await p.keyboard.press("1");
        // Questions with two answers need a second choice and a check.
        if (!(await p.locator(".why").count())) {
          await p.keyboard.press("2");
          await p.keyboard.press("Enter");
        }
        await p.locator(".why").waitFor();
        await p.keyboard.press("Enter");
      }
      await p.locator("h2", { hasText: "of 10 right" }).waitFor();
      const s = await saved((d) => d.results?.length === 1);
      assert.equal(Object.keys(s.answers).length, 10);
      const right = Object.values(s.answers).filter((a) => a.ok).length;
      assert.equal(s.results[0].right, right);
      assert.equal(await p.locator(".review").count(), 10 - right);
      assert.equal(Object.keys(s.active).length, 1);
      if (right < 10) {
        await p.getByText("Fix mistakes").click();
        await p.getByText(`Mistakes · 1 of ${10 - right}`).waitFor();
      }
    });
    await test("a quiz resumes after a reload with the same order", async () => {
      await seed();
      const p = await open("practice");
      await p.getByText("Security & compliance").first().click();
      const text = () => p.locator(".question").innerText();
      await p.locator(".answer").first().waitFor();
      const before = await text();
      await saved((d) => d.quiz);
      await p.reload();
      await p.locator(".answer").first().waitFor();
      assert.equal(await text(), before);
    });
    await test("the mock exam hides answers, flags and submits", async () => {
      await seed();
      const p = await open("practice");
      await p.getByText("Mock exam").click();
      await p.getByText("Mock exam · 1 of 65").waitFor();
      await p.locator(".answer").first().click();
      assert.equal(await p.locator(".why").count(), 0);
      await p.getByText("Flag for review").click();
      await p.getByLabel(/^Question 1, answered, flagged$/).waitFor();
      await p.locator(".grid button").nth(64).click();
      await p.getByText("Mock exam · 65 of 65").waitFor();
      await p.keyboard.press("2");
      await p.keyboard.press("Enter");
      await p.getByText("63 questions still blank").waitFor();
      // Another quiz must not replace a running exam.
      await p.goto(p.url().split("#")[0] + "#/lesson/4");
      await p.locator("button", { hasText: /\d+ questions$/ }).click();
      await p.getByText("Mock exam · 65 of 65").waitFor();
      await p.locator(".submit").click();
      await p.locator(".ask .outline").click();
      await p.locator("h2", { hasText: "of 65 right" }).waitFor();
      const s = await saved((d) => d.quiz?.done);
      assert.equal(s.results[0].total, 65);
      assert.equal(Object.keys(s.answers).length, 65);
    });
    await test("an exam that ran out of time is submitted", async () => {
      await seed();
      const p = await open("practice");
      await p.getByText("Mock exam").click();
      await p.locator(".answer").first().click();
      const s = await saved((d) => Object.keys(d.quiz?.picks || {}).length);
      await p.close();
      await seed({ ...s, quiz: { ...s.quiz, started: Date.now() - 2 * HOUR } });
      const q = await open("practice");
      await q.locator("h2", { hasText: "of 65 right" }).waitFor();
    });
    await test("leaving an exam discards it", async () => {
      await seed();
      const p = await open("practice");
      await p.getByText("Mock exam").click();
      await p.getByText("Leave exam").click();
      await p.getByText("Discard exam").click();
      await p.getByText("Quick 10").waitFor();
      assert.equal((await saved((d) => d.quiz === null)).results.length, 0);
    });
    await test("flashcards flip, repeat and finish", async () => {
      await seed();
      const p = await open("practice");
      await p.getByText("Flashcards", { exact: true }).click();
      await p.getByText("0 due · 10 new").waitFor();
      const first = await p.locator(".flash h2").innerText();
      await p.keyboard.press("Space");
      await p.locator(".flash b").waitFor();
      await p.keyboard.press("1");
      await p.getByText("1 due · 9 new").waitFor();
      assert.equal(await p.locator(".flash h2").innerText(), first);
      for (let i = 0; i < 10; i++) {
        await p.getByText("Show answer").click();
        await p.locator(".rate .outline").nth(1).click();
      }
      await p.getByText("All caught up").waitFor();
      await p.getByText("Learn 10 more").click();
      await p.getByText("0 due · 10 new").waitFor();
      assert.equal(
        Object.keys(
          (await saved((d) => Object.keys(d.cards).length === 10)).cards,
        ).length,
        10,
      );
    });
  }),

  group("tools", 17854, async ({ test, seed, open, read, saved, folder }) => {
    await test("the policy lab decides each example", async () => {
      await seed();
      const p = await open("labs");
      const verdict = () => p.locator(".verdict b").innerText();
      const seen = [];
      for (const name of [
        "Read one folder",
        "Why can't it list?",
        "Allow meets deny",
        "Too much access",
      ]) {
        await p.getByText(name, { exact: true }).click();
        seen.push(await verdict());
      }
      assert.deepEqual(seen, ["Allowed", "Denied", "Denied", "Allowed"]);
      await p.getByLabel("Policy JSON").fill("{ nope");
      assert.match(await alert(p), /not valid JSON/);
    });
    await test("the connection lab explains faults", async () => {
      const p = await open("labs/connection");
      await p.getByText("The page loads").waitFor();
      await p.getByLabel("A web server is listening on port 443").uncheck();
      await p.getByText("Connection refused").first().waitFor();
      await p.getByLabel(/security group allows inbound/).uncheck();
      await p.getByText("Connection timed out").waitFor();
      await p.getByText("Mystery fault").click();
      for (let i = 0; i < 6; i++) {
        if (await p.getByText("Correct", { exact: true }).count()) break;
        await p.locator(".answer").nth(i).click();
      }
      await p.getByText("Correct", { exact: true }).waitFor();
    });
    await test("the subnet, uptime and cost labs calculate", async () => {
      const p = await open("labs/subnets");
      await p.getByText("10.0.1.0/24").waitFor();
      await p.getByText("is in subnet 2 of 256").waitFor();
      await p.getByLabel("VPC range (CIDR)").fill("10.0.0.0/8");
      assert.match(await alert(p), /between \/16 and \/28/);
      await p.getByText("Uptime", { exact: true }).click();
      await p.getByText("98.901%").waitFor();
      await p.getByLabel("Copies").first().fill("2");
      await p.getByText("99.890%").waitFor();
      await p.getByLabel("Copies").first().fill("");
      assert.match(await alert(p), /at least one copy/);
      await p.getByText("Cost", { exact: true }).click();
      await p.getByText("$3.00").waitFor();
    });
    await test("services can be searched and filtered", async () => {
      const p = await open("services");
      assert.equal(await p.locator(".cards section").count(), 109);
      await p.getByLabel("Search services").fill("s3");
      assert.match(await p.locator(".cards h2").first().innerText(), /S3/);
      await p.getByLabel("Search services").fill("zzz");
      await p.getByText("No service matches").waitFor();
      await p.getByLabel("Search services").fill("");
      await p.locator(".chips button", { hasText: "Databases" }).click();
      assert.equal(await p.locator(".cards section").count(), 6);
    });
    await test("search opens lessons, services and notes", async () => {
      await seed({ entries: { 9: { note: "remember the pineapple rule" } } });
      const p = await open();
      for (const [text, expected] of [
        ["pineapple", "Security groups"],
        ["dynamodb keys", "Keys in DynamoDB"],
        ["guardduty", "Services"],
        ["broken", "Labs"],
      ]) {
        await p.keyboard.press("ControlOrMeta+k");
        await p.getByLabel("Search everything").fill(text);
        await p.keyboard.press("Enter");
        await p
          .locator("main h1, main h2", { hasText: expected })
          .first()
          .waitFor();
      }
    });
    await test("notes preview safely and export with readable names", async () => {
      await seed();
      const p = await open("notebook/3");
      assert.ok(await p.getByText("Export .md").isDisabled());
      await p.getByText("Use template").click();
      await p
        .getByLabel("Markdown")
        .fill(
          '# Café\n\n<img src=x onerror="window.bad=1">\n\n[x](javascript:alert(1)) [ok](https://aws.amazon.com)\n\n```json\n{"a": 1}\n```',
        );
      await p.getByText("Split").click();
      await p.locator("article h1", { hasText: "Café" }).waitFor();
      await p.locator("article .hljs-attr").waitFor();
      assert.equal(await p.locator("article a").count(), 1);
      assert.equal(await p.evaluate(() => window.bad), undefined);
      for (let i = 0; i < 2; i++) {
        await p.getByText("Export .md").click();
        await p.getByText("Saved to").waitFor();
      }
      await p.waitForTimeout(300);
      const files = (await readdir(join(folder, "home", "Downloads"))).sort();
      assert.deepEqual(files, [
        "CloudPath - Who secures what 2.md",
        "CloudPath - Who secures what.md",
      ]);
      const text = await readFile(
        join(folder, "home", "Downloads", files[1]),
        "utf8",
      );
      assert.ok(text.startsWith("# Who secures what?\n\n# Café"));
    });
  }),

  group("saving", 17855, async ({ test, seed, open, read, saved, restart }) => {
    await test("edits made while the service is down are saved later", async () => {
      await seed();
      const p = await open("lesson/1");
      await restart(async () => {
        await p.getByLabel("Lesson notes").fill("written offline");
        await p.getByText("Save failed").first().waitFor();
      });
      for (let i = 0; i < 26; i++) {
        if ((await read()).entries?.[1]?.note === "written offline") break;
        await p.waitForTimeout(500);
      }
      assert.equal((await read()).entries[1].note, "written offline");
      await p
        .locator("main > .content > [role=alert]")
        .waitFor({ state: "detached" });
    });
    await test("two windows combine their edits", async () => {
      await seed();
      const [a, b] = [await open("lesson/1"), await open("lesson/2")];
      await a.getByLabel("Lesson notes").fill("from one");
      await saved((d) => d.entries[1]?.note === "from one");
      await b.getByLabel("I can explain the idea").check();
      await b.getByLabel("Lesson notes").fill("from two");
      const s = await saved((d) => d.entries[2]?.note === "from two");
      assert.equal(s.entries[1].note, "from one");
      assert.equal(s.entries[2].read, true);
      assert.equal(
        await b.locator("main > .content > [role=alert]").count(),
        0,
      );
    });
    await test("a backup file restores, and the restore can be undone", async () => {
      await seed({ entries: { 1: { note: "current" } } });
      const p = await open("progress");
      const file = (text) =>
        p.getByLabel("Backup file").setInputFiles({
          name: "backup.json",
          mimeType: "application/json",
          buffer: Buffer.from(text),
        });
      await file("hello");
      await p.getByText("not a CloudPath backup").waitFor();
      await file('{"schema":1,"entries":{"2":{"note":"older"}},"goal":9}');
      await p.getByText("0 lessons finished, 1 note").first().waitFor();
      await p.getByRole("button", { name: "Restore", exact: true }).click();
      const s = await saved((d) => d.goal === 9);
      assert.deepEqual(s.entries, { 2: { note: "older" } });
      await p.getByText(/Automatic copies/).click();
      await p.locator("details .line", { hasText: ":" }).first().click();
      await p.getByRole("button", { name: "Restore", exact: true }).click();
      await saved((d) => d.entries[1]?.note === "current" && !d.entries[2]);
    });
  }),

  group("layout", 17856, async ({ test, seed, open }) => {
    const paths = [
      "overview",
      "roadmap",
      "practice",
      "practice/cards",
      "labs",
      "labs/connection",
      "labs/subnets",
      "labs/uptime",
      "labs/cost",
      "services",
      "calendar",
      "notebook/4",
      "progress",
      "lesson/4",
      "lesson/32",
    ];
    const shots = process.env.SHOTS;
    for (const [width, height] of [
      [1360, 890],
      [900, 700],
      [390, 844],
    ])
      await test("no page overflows at " + width + " pixels", async () => {
        const now = Date.now();
        await seed({
          dark: width === 900,
          entries: {
            1: { done: now },
            2: { done: now },
            3: { done: now },
            4: {
              read: true,
              wrong: 2,
              answer: "Full access to all buckets",
              note: "# IAM\n\n| a | b |\n|---|---|\n| 1 | 2 |",
            },
          },
          blocks: [
            block("a", hour + HOUR),
            block("b", hour - 26 * HOUR, { logged: 60 }),
          ],
          answers: {
            c1: { ok: true, at: 1, misses: 0 },
            s1: { ok: false, at: 1, misses: 1 },
            t1: { ok: true, at: 1, misses: 0 },
          },
          results: [{ at: now, mode: "Quick 10", right: 7, total: 10 }],
          timer: { id: 4, began: now, since: now, spent: 754000 },
        });
        const p = await open("overview", { width, height });
        for (const path of paths) {
          await p.goto(p.url().split("#")[0] + "#/" + path);
          await p.waitForTimeout(150);
          const extra = await p.evaluate(
            () => document.documentElement.scrollWidth - innerWidth,
          );
          assert.ok(extra <= 0, `${path} is ${extra} pixels too wide`);
          if (shots)
            await p.screenshot({
              path: `${shots}/${width}-${path.replace("/", "-")}.png`,
              fullPage: process.env.FULL === "1",
            });
        }
      });
  }),
]);
if (failures.length) {
  console.log("\n" + failures.length + " failed\n" + failures.join("\n"));
  process.exit(1);
}
console.log("\nAll browser tests passed");
process.exit(0);
