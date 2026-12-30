# CloudPath

After building the desktop version, open **CloudPath.app** in `src-tauri/target/release/bundle/macos/`. The first launch may take several seconds while Java starts. The same workspace is available at [127.0.0.1:17843](http://127.0.0.1:17843/) while the desktop app runs. Quit with ⌘Q when finished. If you started a separate service with npm start, stop it in its terminal with Control-C.

## Your first session

1. Select **Start lesson**. Read the explanation and follow the matching section of the linked resource. Online materials need internet. The lesson text, questions, notes and calendar work offline.
2. Choose **Schedule lesson** to reserve that topic. To plan several topics, go to Calendar, drag across free space in Week or Day and leave the plan on Auto. Check the proposed minutes and save. Click a date in Month to pick a time.
3. Drag a session to move it. Hover near its bottom edge to resize. The planner reserves minutes in the order you create sessions. Moving a session keeps its topics. If you need a different order, open the block and choose a lesson. Blocks can run from 15 minutes to 8 hours.
4. Open the block and enter studied minutes or select **Log full session**, then **Save session**. Logging time is independent of finishing a lesson. Missed minutes become available for future plans. A block spanning midnight counts toward its start day.
5. Check the reading and exercise tasks, answer the question and select **Complete lesson**. The right answer comes with an explanation, and Progress tracks past mistakes. You can retake a passed checkpoint without losing your streak.
6. In Notebook, select a lesson and write Markdown. **Split** shows the preview beside the editor. Use the star to pin a note in the favorites filter. **Export .md** creates a new file in Downloads. If macOS asks, grant Downloads access to use exports.

Use the free [AWS Educate labs](https://aws.amazon.com/education/awseducate/) or local exercises. The app requires no AWS credentials and provisions nothing. The original [roadmap](ROADMAP.md) contains additional study and cost guidance. Its checkboxes are independent of the app.

## Two parts

Weeks 1–10 have 30 lessons that build up to your journal project. Weeks 11–16 have 18 lessons on the other exam topics: scaling and delivery, containers and messaging, security services, migration, data and AI, and costs. The app suggests lessons in order, but nothing is locked. If the exam comes first, open week 11 from the Roadmap after week 7 and return to the project later.

## Practice, labs and reference

- **Practice** has 162 original questions grouped like the four domains of the Cloud Practitioner exam (CLF-C02). Take a quick quiz, pick a domain, repeat your mistakes or sit a timed 65-question mock exam. A quiz or exam survives closing the app, but the exam clock keeps running. These are study questions, not real exam questions, so treat the readiness figure as a guide only.
- **Flashcards** bring a card back after a longer gap each time you know it. Ten new cards appear each day.
- **Labs** run entirely in the app: read an IAM policy decision, split a network into subnets, find a broken connection, combine uptimes and estimate a bill. The cost lab uses the rates you type in. It does not look up AWS prices.
- **Services** lists the 109 services in scope for the exam, common mix-ups and services that AWS has renamed.
- Start the **study timer** from a lesson. Stopping it logs the minutes as a session. Set a weekly hour goal in Progress, and the overview shows how far along you are.
- Press **⌘K** to search lessons, services, labs and notes. In a quiz, use the number keys and Enter. In flashcards, use Space and then 1 to 3.

## Keeping your work

Wait for **Saved locally** before quitting. Both interfaces share one workspace on this Mac. The app checks for changes on focus and every ten seconds. If two windows change different things, both changes are kept. If they edit the same note, both versions are kept, one below the other. For anything else, the window that saves last wins. Edits made while the service is down are saved when it returns, as long as the window stays open. There is no cloud sync or account login.

CloudPath copies the workspace before the first change of each day and keeps the last 20 copies. Go to **Progress** to restore one, save the whole workspace to a file or restore from a file. Restoring first copies your current work, so you can undo it.

These copies live in the same database, so they do not protect against losing the disk. For that, use **Save backup** and keep the file elsewhere, or close the app and service and back up the folder `~/Library/Application Support/CloudPath/` containing `study.db`. Restore the folder with the service stopped. Keep backups private. Any local program that can access the loopback API can access this workspace.

## Development

Use Node 22, Maven, a JDK supporting Java 21, Rust and Xcode command line tools. The desktop script packages a private runtime with jlink and signs the build locally.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install the locked JavaScript dependencies |
| `npm run package` | Compile React, run Maven tests and embed the frontend in the service JAR |
| `npm start` | Run the packaged web app locally without the desktop window |
| `npm run dev` | Run Vite alongside the service for live UI changes |
| `npm test` | Check scheduling, scoring, flashcards, labs and merging |
| `npm run e2e` | Drive the packaged app in Chrome, using temporary folders instead of your workspace. Run `npm run package` first |
| `npm run desktop` | Build the JAR, Java runtime and signed macOS app under src-tauri/target/release/bundle/macos |

To change the app, close the old desktop instance before launching the new build. Run `npm run package` and `npm run e2e` after changing the interface.

## Web demo

`npm run dev:web` and `npm run build:web` run Vite in `web` mode. In that mode `ui/backend.ts` uses `ui/browser.ts`, which keeps the workspace and up to five copies in the browser's local storage. If the browser blocks storage, the work lasts only until the page closes. In every other mode `ui/backend.ts` uses `ui/service.ts`, which calls the Java service.

A first visit shows the sample from `ui/demo.ts`, with dates placed around the current day. The demo notice has **Start empty** and **Reset demo**. Each asks first, then replaces the visitor's notes, sessions and progress with an empty workspace or a fresh sample. Once the notice is hidden, both buttons are at the bottom of the page.

`demo/head.ts` adds the description and link preview tags. `demo/public/` holds the preview image and `robots.txt`. The demo builds into `dist-web`, while the Mac app is built from `dist`, so the demo's storage, sample, notice and public files never end up in the Mac app's bundle.

## Code map

- `ui/main.tsx` owns navigation, theme and the session dialog. Dashboard.tsx computes the overview and progress views.
- `ui/course.ts` holds the sixteen weeks and checkpoint content. Lesson IDs come from array positions. Append in groups of three or migrate saved IDs before reordering existing rows. Each new row also needs a guide in `ui/materials.ts`, a reason in `ui/bank.ts` and, for each new week, an icon in `ui/Journey.tsx`.
- `ui/Study.tsx` renders the roadmap, lesson and notebook. `ui/Planner.tsx` handles the calendar. Scheduling rules live in `ui/model.ts` and are tested in `tests/`.
- `ui/store.ts` queues writes to the backend chosen in `ui/backend.ts`. StudyStore in `src/main/java/study/cloudpath/` uses one revisioned JSON document in SQLite for this single-user app. Keep the revision check if replacing storage later.
- `ui/bank.ts` holds the questions and `ui/services.ts` the service list. `ui/quiz.ts` scores quizzes, `ui/cards.ts` schedules flashcards and `ui/sim.ts` calculates the labs. `ui/Practice.tsx`, `ui/Labs.tsx` and `ui/Library.tsx` display them.
- `ui/nav.ts` keeps the current page in the address, such as `#/lesson/4`, so refresh and Back work. `ui/parts.tsx` holds shared pieces, including dialogs and the error screen.
- `ui/Search.tsx`, `ui/Timer.tsx`, `ui/Goal.tsx` and `ui/Progress.tsx` hold search, the timer, the weekly goal, and progress with backups.
- `src-tauri/src/main.rs` starts or reuses the loopback service and directs external HTTPS links to the default browser. `scripts/desktop.sh` packages the runtime.
