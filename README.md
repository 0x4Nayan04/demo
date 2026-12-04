# Focus Streak

Focus Streak is a beginner-friendly open-source practice project for tracking daily habits and focused study. Use it to practise contributing while building a useful app with React, TypeScript and Vite.

- Add habits and check them in each day.
- Use the Pomodoro timer for focus sessions and breaks. Choose a habit to link a completed focus session to its daily check-in.
- View habit check-ins and completed focus minutes in History.
- Choose a light, dark or system theme.

Your data is stored in your browser's localStorage. There are no accounts or backend. Clearing the site's browser storage deletes your saved data. See [storage details](docs/storage.md).

## Screenshots

![Focus Streak in light theme](docs/screenshots/light.png)

![Focus Streak in dark theme](docs/screenshots/dark.png)

## Run locally

You'll need Node.js 22 and npm. In the project folder, run:

```bash
npm ci
npm run dev
```

Open the local address printed by Vite. Stop the server with Ctrl+C.

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run check` | Run lint, formatting checks, type checking, tests and a production build |
| `npm test` | Run tests once (`npm run test:watch` watches for changes) |
| `npm run lint` | Check for lint issues |
| `npm run format` / `npm run format:check` | Format supported files / check formatting |
| `npm run typecheck` | Check TypeScript types |
| `npm run build` / `npm run preview` | Build the app / preview the production build locally |

## Project structure

- `src/main.tsx` and `src/App.tsx` start the app and provide its main view.
- `src/features/` contains the habits, timer and history features.
- `src/components/` contains shared layout and UI components.
- `src/lib/` contains shared logic, including storage, dates and timer helpers. Tests live alongside the code.
- `docs/` contains supporting documentation.

## Contributing

This repository is a place to practise the open-source workflow. Your first merged, workflow-compliant pull request is the gate before contributing to real organisations; a reviewer will ask you to explain a line or decision in it.

The repository and its automation are being prepared for publishing. Start with the [contributing guide](CONTRIBUTING.md), then read the [contributor guide](GUIDE.md) and [code of conduct](CODE_OF_CONDUCT.md).
