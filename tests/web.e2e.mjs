// Drives the public demo in Chrome. Run "npm run build:web" first.
// Everything happens in throwaway browser profiles against the built files.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { chromium } from "playwright";

const PORT = 17861;
const base = "http://127.0.0.1:" + PORT;
const root = fileURLToPath(new URL("../dist-web/", import.meta.url));
const pages = [
  "overview",
  "roadmap",
  "practice",
  "labs",
  "services",
  "calendar",
  "notebook",
  "progress",
  "lesson/19",
];
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
  ".txt": "text/plain",
};
// Serve with the same security headers that the live site will send.
const vercel = await readFile(
  new URL("../vercel.json", import.meta.url),
  "utf8",
)
  .then(JSON.parse)
  .catch(() => ({}));
const headers = Object.fromEntries(
  (vercel.headers || [])
    .filter((rule) => rule.source === "/(.*)")
    .flatMap((rule) => rule.headers.map((h) => [h.key, h.value])),
);
const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url, base);
  const file = join(root, pathname === "/" ? "index.html" : pathname);
  try {
    const body = await readFile(file);
    const type = types[extname(file)] || "application/octet-stream";
    res.writeHead(200, { ...headers, "Content-Type": type }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});

let browser;
const failures = [];
async function close() {
  // Chrome can be slow to report that it has quit. Do not wait for that.
  await Promise.race([
    browser?.close(),
    new Promise((r) => setTimeout(r, 3000).unref()),
  ]);
  server.closeAllConnections();
  server.close();
}
// Nothing here should take this long. Stop instead of hanging.
setTimeout(async () => {
  console.log("\nTimed out\n" + failures.join("\n"));
  await close();
  process.exit(1);
}, 90000).unref();

// A group runs its tests in order. Groups run at the same time.
async function group(name, run) {
  const contexts = [];
  const problems = [];
  async function profile({ width = 1360, height = 890, init } = {}) {
    const context = await browser.newContext({ viewport: { width, height } });
    contexts.push(context);
    // Any of these fails the test, whatever it was checking.
    context.on("request", (r) => {
      const url = new URL(r.url());
      if (url.protocol === "data:" || url.protocol === "blob:") return;
      if (url.origin !== base || url.pathname.startsWith("/api"))
        problems.push("unwanted request: " + r.url());
    });
    context.on("response", (r) => {
      if (r.status() >= 400) problems.push(r.status() + " for " + r.url());
    });
    context.on("console", (m) => {
      if (m.type() === "error") problems.push("console: " + m.text());
    });
    context.on("weberror", (e) =>
      problems.push("page error: " + e.error().message),
    );
    await context.addInitScript(() =>
      document.addEventListener("securitypolicyviolation", (e) =>
        console.error(
          "CSP blocked " + e.violatedDirective + " " + e.blockedURI,
        ),
      ),
    );
    if (init) await context.addInitScript(init);
    return context;
  }
  async function open(path = "", options = {}) {
    const context = options.context || (await profile(options));
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    await page.goto(base + "/#/" + path);
    await page.locator(".shell").waitFor();
    return page;
  }
  async function test(title, fn) {
    try {
      await fn();
      assert.deepEqual(problems, []);
      console.log("ok    " + name + ": " + title);
    } catch (e) {
      const seen = problems.slice(0, 5).join("\n      ");
      failures.push(
        name + ": " + title + "\n      " + e.message + "\n      " + seen,
      );
      console.log("FAIL  " + name + ": " + title);
    }
    problems.length = 0;
    while (contexts.length) await contexts.pop().close();
  }
  await run({ test, open, profile });
}

const notice = (p) => p.getByRole("region", { name: "Demo" });
const dialog = (p) => p.getByRole("dialog");
const click = (within, name) =>
  within.getByRole("button", { name, exact: true }).click();
const shows = (p, text) => p.getByText(text, { exact: true }).first().waitFor();
const note = (p) => p.getByLabel("Markdown", { exact: true });
const visit = async (p, path) => {
  await p.evaluate((hash) => (location.hash = hash), "#/" + path);
  await p.locator(".content > *").first().waitFor();
};
// Waits for the browser to hold this text, however the workspace is stored.
const stored = (p, text) =>
  p.waitForFunction(
    (t) => Object.values(localStorage).some((v) => v.includes(t)),
    text,
  );
// Start empty and Reset demo both ask first.
async function replace(p, name) {
  await click(notice(p), name);
  await click(dialog(p), name);
}
// Waits for focus to return to this demo button.
const focused = (p, name) =>
  p.waitForFunction((n) => document.activeElement?.textContent === n, name);
async function download(p, name) {
  const [file] = await Promise.all([
    p.waitForEvent("download"),
    click(p, name),
  ]);
  const path = await file.path();
  return { name: file.suggestedFilename(), text: await readFile(path, "utf8") };
}
async function fits(p, path) {
  const wide = await p.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(wide <= 375, path + " is " + wide + " px wide");
}

async function visitor({ test, open }) {
  await test("the first visit shows sample progress", async () => {
    const p = await open();
    await shows(p, "20 / 48");
    await p.getByText(/^[67] days$/).waitFor();
    await notice(p).getByText("This is a demo").waitFor();
    assert.equal(
      await notice(p).getByRole("link").getAttribute("href"),
      "https://github.com/James-hg/CloudPath",
    );
    await stored(p, "server-hours");
  });
  await test("every page renders without errors or outside requests", async () => {
    const p = await open();
    for (const path of pages) {
      await visit(p, path);
      const text = await p.locator(".content").innerText();
      assert.ok(!text.includes("could not be shown"), path);
    }
    await visit(p, "practice/cards");
    await p.getByRole("button", { name: "Show answer" }).click();
  });
  await test("every page fits a 375 px phone", async () => {
    const p = await open("", { width: 375, height: 812 });
    for (const path of [...pages, "practice/cards"]) {
      await visit(p, path);
      await fits(p, path);
    }
    await visit(p, "overview");
    await click(notice(p), "Reset demo");
    await dialog(p).waitFor();
    await fits(p, "the dialog");
    await click(dialog(p), "Cancel");
    await click(notice(p), "Hide demo notice");
    await notice(p).getByRole("button", { name: "Start empty" }).waitFor();
    await fits(p, "the page foot");
  });
}

async function editing({ test, open, profile }) {
  await test("an edited note survives a reload", async () => {
    const p = await open("notebook/1");
    await note(p).fill("Kept after a reload");
    await stored(p, "Kept after a reload");
    await p.reload();
    await note(p).waitFor();
    assert.equal(await note(p).inputValue(), "Kept after a reload");
  });
  await test("two tabs both keep their edits", async () => {
    const context = await profile();
    const first = await open("notebook/4", { context });
    const second = await open("notebook/5", { context });
    await note(first).fill("Written in the first tab");
    await stored(first, "Written in the first tab");
    await note(second).fill("Written in the second tab");
    await stored(second, "Written in the second tab");
    for (const p of [first, second]) {
      await p.reload();
      await visit(p, "notebook/4");
      assert.equal(await note(p).inputValue(), "Written in the first tab");
      await visit(p, "notebook/5");
      assert.equal(await note(p).inputValue(), "Written in the second tab");
    }
  });
  await test("dark mode survives a reload", async () => {
    const p = await open();
    await p.getByTitle("Toggle theme").click();
    await p.locator(".shell.dark").waitFor();
    await p.waitForFunction(() =>
      Object.values(localStorage).some((v) => v.includes('"dark":true')),
    );
    await p.reload();
    await p.locator(".shell.dark").waitFor();
  });
  await test("notes export as Markdown", async () => {
    const p = await open("notebook/1");
    const file = await download(p, "Export .md");
    assert.match(file.name, /\.md$/);
    assert.match(file.text, /^# What is cloud computing\?/);
    assert.match(file.text, /server-hours/);
  });
}

async function workspace({ test, open, profile }) {
  await test("Start empty and Reset demo ask first", async () => {
    const p = await open();
    // Keyboard only: open, leave with Escape and land back on the button.
    const start = notice(p).getByRole("button", { name: "Start empty" });
    await start.press("Enter");
    await dialog(p).waitFor();
    await p.keyboard.press("Escape");
    await dialog(p).waitFor({ state: "detached" });
    assert.ok(await start.evaluate((el) => el === document.activeElement));
    await shows(p, "20 / 48");
    await replace(p, "Start empty");
    await shows(p, "0 / 48");
    await p.reload();
    await shows(p, "0 / 48");
    await replace(p, "Reset demo");
    await shows(p, "20 / 48");
    await focused(p, "Reset demo");
  });
  await test("an edit made just before a reset stays gone", async () => {
    const p = await open("notebook/4");
    // Hold the save lock, so the edit is still being saved during the reset.
    await p.evaluate(
      () =>
        new Promise((held) =>
          navigator.locks.request(
            "cloudpath.workspace",
            () =>
              new Promise((release) => {
                window.release = release;
                held();
              }),
          ),
        ),
    );
    await note(p).fill("Typed just before");
    await replace(p, "Start empty");
    await p.evaluate(() => window.release());
    await focused(p, "Start empty");
    assert.equal(await note(p).inputValue(), "");
    // A new edit saves on top of the empty workspace and brings nothing back.
    await note(p).fill("Typed just after");
    await stored(p, "Typed just after");
    await p.reload();
    await note(p).waitFor();
    assert.equal(await note(p).inputValue(), "Typed just after");
    await visit(p, "overview");
    await shows(p, "0 / 48");
  });
  await test("a second tab follows a reset", async () => {
    const context = await profile();
    const first = await open("", { context });
    const second = await open("notebook/4", { context });
    const search = second.getByLabel("Search notes");
    await search.fill("IAM");
    await replace(first, "Start empty");
    await second.waitForFunction(
      () => document.querySelector("textarea").value === "",
    );
    // What was typed into the old screen is gone too.
    assert.equal(await search.inputValue(), "");
    await note(second).fill("From the second tab");
    await stored(second, "From the second tab");
    await visit(first, "progress");
    await shows(first, "0 lessons finished · 0 checkpoints passed");
  });
  await test("a hidden notice keeps its actions at the page foot", async () => {
    const p = await open();
    await click(notice(p), "Hide demo notice");
    await p.locator(".demo-bar").waitFor({ state: "detached" });
    await p.reload();
    await p.locator(".demo-foot").waitFor();
    assert.equal(await p.locator(".demo-bar").count(), 0);
    await replace(p, "Start empty");
    await shows(p, "0 / 48");
    await replace(p, "Reset demo");
    await shows(p, "20 / 48");
  });
  await test("a backup file downloads and restores", async () => {
    const p = await open("progress");
    const file = await download(p, "Save backup");
    assert.match(file.name, /\.json$/);
    assert.ok(Object.keys(JSON.parse(file.text).entries).length >= 20);
    await replace(p, "Start empty");
    await shows(p, "0 lessons finished · 0 checkpoints passed");
    await p.getByLabel("Backup file").setInputFiles({
      name: file.name,
      mimeType: "application/json",
      buffer: Buffer.from(file.text),
    });
    await click(dialog(p), "Restore");
    await shows(p, "20 lessons finished · 20 checkpoints passed");
    await stored(p, "server-hours");
    await p.reload();
    await shows(p, "20 lessons finished · 20 checkpoints passed");
  });
}

// Some privacy settings make every use of storage throw.
function block() {
  for (const name of ["localStorage", "sessionStorage"])
    Object.defineProperty(window, name, {
      get() {
        throw new DOMException("Blocked", "SecurityError");
      },
    });
}
async function blocked({ test, open }) {
  await test("the demo works when storage is blocked", async () => {
    const p = await open("", { init: block });
    await shows(p, "20 / 48");
    await visit(p, "notebook/1");
    await note(p).fill("Only in memory");
    await visit(p, "overview");
    await visit(p, "notebook/1");
    assert.equal(await note(p).inputValue(), "Only in memory");
    await click(notice(p), "Hide demo notice");
    await p.locator(".demo-foot").waitFor();
    for (const path of pages) await visit(p, path);
  });
  await test("Start empty and Reset demo work without storage", async () => {
    const p = await open("", { init: block });
    // A reload would lose the only copy, and this mark with it.
    await p.evaluate(() => (window.sameLoad = true));
    await replace(p, "Start empty");
    await shows(p, "0 / 48");
    await focused(p, "Start empty");
    await replace(p, "Reset demo");
    await shows(p, "20 / 48");
    assert.ok(await p.evaluate(() => window.sameLoad));
  });
}

const began = Date.now();
try {
  await new Promise((done, fail) =>
    server.once("error", fail).listen(PORT, "127.0.0.1", done),
  );
  browser = await chromium.launch({ channel: "chrome" });
  await Promise.all([
    group("visitor", visitor),
    group("editing", editing),
    group("workspace", workspace),
    group("blocked", blocked),
  ]);
} catch (e) {
  failures.push(e.message);
} finally {
  await close();
}
const seconds = Math.round((Date.now() - began) / 1000);
const summary = [
  ...failures,
  "",
  failures.length + " failed in " + seconds + " s",
];
// Exit once the results are out, even if Chrome has not finished quitting.
process.stdout.write("\n" + summary.join("\n") + "\n", () =>
  process.exit(failures.length ? 1 : 0),
);
