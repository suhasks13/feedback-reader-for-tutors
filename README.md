# Feedback Reader for Tutors

A student workspace that turns tutor comments into a ranked action plan. The Next.js App Router application uses React, TypeScript, Tailwind CSS, Lucide React, local Inter fonts and an accessible SVG progress chart. It runs without a database, API keys or AI services.

## Run locally

Install Node.js 24 and npm, then run these commands from the directory containing `package.json`.

```sh
npm ci
npm run dev
```

Open the URL printed by Next.js. For a production run, use `npm run build` followed by `npm start`.

## Try the demo

1. Open **Dashboard** in a fresh browser profile. Alex starts with 7 of 12 tasks completed (58%).
2. Select **View feedback** in the recommendation. Read the original English rubric comment, explanation and suggested edit.
3. Choose **Start task**, then **Mark as completed**. The dashboard now shows 8 of 12 (67%) and recommends the mathematics calculation task.
4. Open **Progress** to review the completion or reopen it. Filter **All Feedback** by subject, source, priority or status, or use Ctrl/Command + K for global search.
5. Add a new comment. Choose High and a date earlier than the other unresolved items to see it recommended immediately.

**Settings** lets you change the display name, download your records as JSON, clear the workspace or restore the 12 sample entries. Clearing and restoring replace current records after confirmation.

## How it works

- Each feedback item owns one task and one status. The dashboard counts both Pending and In Progress as unfinished. High priority counts unresolved high-priority items.
- The recommendation excludes completed tasks, orders remaining items by High, Medium, Low, then chooses the earliest date received. If dates match, the first item added wins. Recent feedback follows entry order.
- The rules in `lib/feedback.ts` look for keywords in the comment, then the title. Unfamiliar topics get a guided revision step based on the title and subject. These suggestions can miss context. The original text is stored independently and shown with spaces and line breaks preserved.
- The client reads and writes `feedback-reader:v1` in localStorage and listens for updates from other tabs. Data stays in the same browser profile and site origin. There is no account, cloud sync or server backup. Use fictional examples on shared machines. If storage is unavailable, a warning explains that changes are temporary.
- The five application routes are `/`, `/feedback`, `/plan`, `/progress` and `/settings`. Feedback details and entry forms open as keyboard-accessible dialogs.

## Verify

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

For browser tests, start the production build with `npm start`. In another terminal, set `TEST_BASE_URL` to the server URL printed at startup. Then run the following commands.

```sh
npx playwright install chromium
npm run test:e2e
```

Playwright uses isolated desktop and mobile Chromium sessions. It tests the main completion journey, reload persistence, reopening tasks, form validation, verbatim comment storage, recommendation order and filters. Set `CHROMIUM_PATH` only to use a separately installed Chromium executable.

## Deploy on Vercel

1. Push this directory to a GitHub repository, including the lockfile and `public/books.webp`. Exclude `.next`, `node_modules` and local environment files.
2. In Vercel, select **Add New → Project**, import the repository and select the folder containing `package.json` as the root.
3. Choose **Next.js** and Node.js 24.x. Use the default install, build and output settings. No environment variables are needed.
4. Deploy and open the production domain. Verify that a completed task stays completed after refreshing the same domain.

For a direct deployment, run `npx vercel --prod` from the project root after signing into Vercel. Each distinct deployment hostname has its own browser storage.
