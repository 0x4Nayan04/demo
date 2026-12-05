# AGENTS.md

## Before making changes

Read `README.md` for setup and `CONTRIBUTING.md` for repository conventions, including commit and PR style. Inspect the relevant code before editing it.

Follow the requested scope. Preserve existing changes and avoid unrelated refactors. Ask when requirements conflict or a significant decision is unclear.

## Project

Focus Streak is a React, TypeScript, and Vite app. Data is stored locally in the browser.

- `src/components/`: shared UI and layout.
- `src/features/`: timer, habits, and history.
- `src/lib/`: shared logic and storage.
- `src/types.ts`: shared data types.
- `src/index.css`: styles and design tokens.
- `docs/storage.md`: persisted data format.

## Commands

- `npm ci`: install dependencies.
- `npm run dev`: start the development server.
- `npm test`: run tests.
- `npm run check`: run lint, formatting checks, type checking, tests, and the production build.

## Code conventions

Use the existing components, design tokens, and Lucide icons. Match nearby code and keep changes simple. Add dependencies only when needed.

Keep TypeScript types explicit where they clarify behavior. Keep shared business logic separate from presentation.

Preserve existing saved data when changing storage. Handle invalid input and failure states without silently losing data.

Maintain keyboard access, accessible control names, responsive layouts, light and dark themes, and reduced-motion support.

## Verification

Add meaningful tests for changed behavior and regression tests for bug fixes. Run `npm run check` after code changes. For documentation-only changes, check accuracy and links.

For UI changes, check the affected screens at desktop and mobile sizes. Report what was tested, any failures, and checks that were not run. Do not invent results.

## Git and handoff

Follow the commit and PR style in `CONTRIBUTING.md`. Do not commit secrets, temporary files, or unrelated changes. Do not discard work, rewrite shared history, push, or publish without authorization.

Summarize what changed, why it changed, how it was verified, and any remaining limitations.
