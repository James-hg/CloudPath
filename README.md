# CloudPath

CloudPath is a personal AWS study planner for macOS and the browser. Drag an hour onto the calendar and it fills the time with unfinished lessons. Each lesson brings together a short reading, a timestamped video, an exercise, a checkpoint and your notes.

The app runs locally without an AWS account, API keys or hosting. Lessons, practice questions and simulations work offline. Linked videos and external courses need internet access.

![CloudPath overview with sample progress and a hiker marking the current chapter](docs/images/overview.png)

## What you can study

- **Weeks 1–10** cover cloud fundamentals, IAM, networking, storage and serverless design. The final three weeks walk you through building a learning journal.
- **Weeks 11–16** cover scaling, containers, messaging, security, migration, data, AI and cost management.
- **Practice** includes flashcards, topic quizzes, missed-question review and a timed 65-question mock exam. The questions are original study material for Cloud Practitioner (CLF-C02). Scores are estimates of your progress.
- **Local labs** let you experiment with IAM decisions, subnetting, connectivity, availability and costs without creating cloud resources.

| Interactive roadmap | Local simulations |
| --- | --- |
| ![Chapter trail and lesson checklist](docs/images/roadmap.png) | ![Interactive lab exercises](docs/images/labs.png) |

## Run in a browser

Install Node.js 22.12 or newer in the 22.x line, npm, JDK 21 or 24 and Maven 3.9. Make sure Maven and your terminal both use a compatible JDK.

```sh
git clone https://github.com/James-hg/CloudPath.git
cd CloudPath
npm ci
npm run package
npm start
```

Open [CloudPath on port 17843](http://127.0.0.1:17843/). The first build downloads dependencies. Stop the server with Ctrl+C.

For a first session, open **Calendar**, drag across a free hour and save the suggested study plan. Select a lesson, start its timer and write down your answer before taking the checkpoint. Press **⌘K** to find a lesson, service, lab or note.

## Web demo

The same interface also builds as a static site for showing the app. It has no backend and no account. Each visitor's data stays in their own browser, and the first visit shows sample progress. Clearing site data removes it, so use **Save backup** to keep a copy.

The demo needs Node.js and npm, but not Java or Maven. After `npm ci`, run it locally.

```sh
npm run dev:web
```

Build the site into `dist-web`, then test that build in Google Chrome.

```sh
npm run build:web
```

```sh
npm run e2e:web
```

To deploy it on Vercel, import the GitHub repository as a new project. The install command, build command, output folder and response headers come from `vercel.json`.

## Build the Mac app

Install Rust with Cargo and the Xcode command line tools. After `npm ci`, run the following from the project root.

```sh
npm run desktop
open src-tauri/target/release/bundle/macos/CloudPath.app
```

The script bundles Java and signs the app locally. The desktop window starts its own service or reuses one already running. You can open the browser version alongside it.

## Data and backups

Both interfaces use the same SQLite database at `~/Library/Application Support/CloudPath/study.db` on macOS. The server listens on loopback and assumes one trusted local user. Keep it off public networks.

**Progress → Save backup** exports your workspace. Keep a copy outside the app folder. You can also export individual notebook entries as Markdown.

## Development

React and TypeScript render the interface. Spring Boot serves the frontend and handles storage. Tauri manages the desktop window and Java process.

| Location | Responsibility |
| --- | --- |
| [ui](ui/) | Screens, lesson content, scheduling and practice logic |
| [ui/backend.ts](ui/backend.ts) | Chooses local service storage or browser storage |
| [demo](demo/) | Extra page tags, preview image and robots.txt for the web demo |
| [src/main/java](src/main/java/study/cloudpath/) | Local HTTP API and SQLite persistence |
| [src-tauri](src-tauri/) | Desktop launcher and packaging configuration |
| [tests](tests/) | TypeScript unit tests and Chrome integration tests |

Run `npm run dev` in a second terminal while the Java service is running for live frontend changes. Use the URL Vite prints.

| Command | What it does |
| --- | --- |
| `npm test` | Checks scheduling, quizzes, flashcards, simulations, workspace merging, browser storage and the demo sample |
| `npm run package` | Runs TypeScript checks, the production build and Maven tests, and builds the JAR |
| `npm run e2e` | Tests the packaged app in Google Chrome with temporary study data. Run the package step first. |
| `npm run dev:web` | Runs the web demo with live changes |
| `npm run build:web` | Runs TypeScript checks and builds the web demo into `dist-web` |
| `npm run e2e:web` | Tests the built demo in Google Chrome. Run `npm run build:web` first. |

See the [user and developer guide](CLOUDPATH.md) for keyboard shortcuts, backup behavior and how to extend the curriculum. The [standalone study plan](ROADMAP.md) covers the first ten weeks.
