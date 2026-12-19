# StudySprint

A responsive, browser-based study planner for the upGrad IAIB 2026 screening project. Log sessions, see where your study time goes, and decide what to revise next.

## Run locally

Install Node.js 20.19+ or 22.12+ (or a newer supported version), then run:

```sh
npm install
npm run dev
```

Open the local address printed in the terminal. To run tests and build:

```sh
npm test
npm run build
npm run preview
```

The production files are in `dist/`. This project was developed with pnpm as well, so `pnpm install`, `pnpm test`, and `pnpm build` also work.

## Features

- Add and edit dated sessions with a subject, minutes and confidence from 1 to 5.
- View newest-first history, search by subject, filter by subject or date, and delete with confirmation.
- Set a weekly hours goal up to 70 hours and view rolling seven-day totals, a subject-time pie chart, the lowest-confidence subject and goal progress.
- See date-based revision reminders and the remaining goal time.
- Get a transparent, rule-based study suggestion and use a focus timer that saves elapsed time to the selected subject on stopping, closing or completing.
- Track the current and best study streak across consecutive local calendar days.
- Log sessions from today or the previous six days, with a 10-hour session limit and a 24-hour daily total limit. Choose a suggested subject or type a custom topic, including combinations such as Maths · Algebra.
- Explore fictional demo data. A new browser starts with labeled demo sessions. Manage demo data from the header or Settings. Removing demo records leaves other records intact.
- Use the dashboard on desktop or mobile without an account.

## Screenshots

![StudySprint dashboard](screenshots/dashboard.jpg)

![Mobile dashboard](screenshots/mobile.jpg)

![Subject-time pie chart](screenshots/subject-pie.jpg)

![Button hover highlight](screenshots/button-highlight.jpg)

## Design references

The interface uses a graph-paper canvas, ink typography, cobalt actions and a yellow highlighter treatment. Manrope is used for controls and body text, with Fraunces for the dashboard headline. Fonts are bundled locally. The animated goal donut shows the share of the weekly study-hours target completed.

The mobile layout keeps the weekly goal prominent and uses a fixed bottom navigation bar. The goal donut sweeps from zero with a moving highlight and counting percentage. It animates when the goal or sessions change. The subject pie chart has a selectable legend showing minutes and percentage of the seven-day total. Buttons highlight on hover and retain visible keyboard focus. Yellow text markers appear on hover for key values, subjects and reminder details. Reduced-motion preferences are respected.

The visual direction takes inspiration from the graph-paper and highlighting treatment on [PaperGrinder](https://papergrinder.com/). The interface, SVG graphics and code in this project were implemented for StudySprint. No PaperGrinder branding or assets are included. Follow the official participation rules and disclose references in the submission.

- [W3C contrast guidance](https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html) informed text and background choices.

## Calculation rules

The seven-day window includes today and the previous six local calendar dates. Total hours equal minutes divided by 60. The goal percentage is capped at 100% for display. Confidence is averaged per session for each subject in that window. The lowest average wins, with alphabetical ordering to resolve ties. Revision reminders use the most recent saved session for each subject and appear after three or more calendar days. History filters do not affect dashboard totals.

Weekly goals must be greater than zero and at most 70 hours. Previously saved goals above 70 are displayed at the new maximum with a warning.

New sessions use the same seven-day window. Existing older records remain visible and can be corrected without changing their original date. The daily limit includes every subject and excludes the record being edited. The subject picker offers suggestions and accepts custom names. Basic text checks reject obvious random strings, but cannot determine the meaning of every name. Previously saved subject names can be retained when editing. The current streak counts consecutive study dates ending today or yesterday. The best streak uses all saved dates.

The coach ranks subjects by recent average confidence, treating subjects without a session in the seven-day window as needing review. It breaks ties by inactivity and then name. It suggests up to 25 minutes, limited by remaining goal time, or 15 minutes after the goal is met. The coach uses local rules and does not call an AI model.

## Testing

The Node tests cover date validation, seven-day boundaries, session and daily limits, subject validation, streaks, aggregation, edits and deletions, goal completion, ties, reminders, filtering, demo data, storage failures and the 70-hour goal limit. Run `npm test` and `npm run build` to verify the current version. Browser checks covered adding, editing and deleting a test session, validation, search, subject and date filtering, clearing filters, persistence after reload, goal limits, timer controls, keyboard submission and navigation. Phone and tablet layouts were reviewed at 320, 375 and 768 pixels. Browser testing used an isolated local preview.

The submission-folder review on 19 December 2026 passed all 15 automated tests and the production build. The public deployment and private-window check remain pending.

The updated donut was also checked after refresh. Adding a 60-minute test session changed progress from 60% to 70% and persisted after reload. Changing the goal to 12 hours also persisted, with 7 of 12 hours shown after reload. Screenshots use fictional test data.

## Privacy and limitations

Sessions and the goal are stored in the current browser's local storage. They do not sync across devices. Clearing browser data removes saved sessions. If storage is unavailable, the app displays a warning and can still be used until the page closes. The focus timer excludes paused time, rounds partial minutes up and saves a session on stop or completion. Closing the timer dialog also saves elapsed time. Closing the browser tab before saving can lose the active timer. Use fictional study data for the hackathon demonstration.

## Tools used

- OpenAI Codex for AI-assisted planning, implementation and testing.
- React and React DOM for the interface.
- Vite and its build dependencies for development and production builds.
- CSS and inline SVG for styling, icons and charts.
- Manrope and Fraunces, bundled locally through Fontsource.
- Node.js, its built-in test runner, and pnpm for development and testing.
- PowerShell for workspace commands and the in-app browser for visual and interaction checks.
- Web search and the upGrad IAIB and PaperGrinder websites for event and design reference research.
- Python and pdfplumber to read the supplied problem statement during submission review.

## Deploy

On a static host such as Vercel or Netlify, import the repository, use `npm run build` as the build command and `dist` as the output directory. No environment variables or server are required. Test the deployed URL in a private browser window before submitting it.

The included `vercel.json` configures Vite, `npm install`, `npm run build` and the `dist` output directory. Import this repository into Vercel and deploy. See [the release checklist](RELEASE-CHECKLIST.md) and [video script](VIDEO-SCRIPT.md) for submission preparation.

The [official IAIB page](https://sot.upgrad.com/events/iaib) describes the screening format. Follow the participant portal’s official Screening Round Guidelines & Rules of Participation if they differ from the supplied problem statement.

## Problem statement section 6

| Rule | Implementation |
|---|---|
| Laptop and phone | Responsive sidebar, stacked cards and mobile history rows |
| No login or sign-up | The dashboard opens directly |
| Browser storage | Sessions and goal use localStorage |
| Fictional data only | Demo sessions are fictional and labeled |
| Tool disclosure | See Tools used above and disclose additional tools in the submission form |
| No secrets in repository | The app needs no credentials or API keys |
| Rolling week | Today and the previous six local calendar days |

## Submission checklist

- [x] F1 Session form and validation
- [x] F2 Persistent newest-first history
- [x] F3 Edit and delete with immediate recalculation
- [x] F4 Search, subject and date filters
- [x] F5 Editable goal and four dashboard metrics
- [x] F6 Dynamic goal and date-based reminders
- [x] Responsive layout, local storage and no login
- [x] Fictional demo data and rule-based coach
- [x] Automated tests and production build
- [x] README, tools and screenshots
- [ ] Publish a public GitHub repository
- [ ] Deploy and verify the live URL
- [ ] Record and submit the 2–3 minute explanation video

The problem statement lists the submission deadline as 19 December 2026, 11:59 PM IST. Keep the live app available until 27 December 2026 and follow the official screening rules in the participant portal.

