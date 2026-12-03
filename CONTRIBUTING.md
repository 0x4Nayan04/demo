# Contributing to Focus Streak

Welcome! Focus Streak is a place to practise the open-source workflow. Your first merged, workflow-compliant pull request (PR) is the gate before you move on to contributing to real organisations. A reviewer will ask you to explain a line or decision in that PR.

The repository and its automation are being prepared for publishing. The steps below describe the intended student workflow once the maintainer has set up access and enabled the checks.

## Get ready

You need a GitHub account, Git, and Node.js 22 with npm. The repository is private: ask the maintainer to add you to the organisation and give you access. The organisation must also allow private repository forking before you can fork it.

1. Open the repository on GitHub and select **Fork**. Create a fork in your account.
2. Clone your fork using the URL GitHub shows you, then enter the folder:

   ```bash
   git clone <your-fork-url>
   cd demo
   npm ci
   npm run dev
   ```

   If your clone folder has a different name, use that name instead of `demo`. Open the local address printed by Vite. Stop the server with Ctrl+C.
3. Add the original repository as `upstream`, using its GitHub clone URL:

   ```bash
   git remote add upstream <original-repository-url>
   ```

Run `npm run check` before submitting. It runs lint, formatting checks, type checking, tests, and a production build. `npm test` runs the tests alone. The [etiquette guide](GUIDE.md) has examples and advice for working with others; follow the [code of conduct](CODE_OF_CONDUCT.md).

## Claim an issue

Read the issue and its acceptance criteria. You may choose any difficulty level. Comment `/claim` on an unassigned issue and wait until you are assigned before starting. You may have only one open issue assignment at a time. Ask questions on the issue, and do not take over someone else's work. Comment `/unclaim` if you cannot continue. A claim with no linked PR may be released after seven days; check the issue for updates.

## Make your change

Start from the latest upstream `main`, then create a branch for your assigned issue:

```bash
git switch main
git fetch upstream
git pull --ff-only upstream main
git switch -c fix/19-focus-ring
```

Use `<type>/<issue>-<slug>`, replacing the example with your issue number and a short description. Types include `feat`, `fix`, `docs`, `test`, and `chore`. Keep the change to that one issue; raise unrelated problems separately instead of fixing them in this PR.

The app entry point is `src/main.tsx` and the main view is `src/App.tsx`. Feature code is in `src/features/`, shared logic is in `src/lib/`, and reusable components are in `src/components/`. Tests sit alongside the code. For storage details, see [docs/storage.md](docs/storage.md).

Test your change, including the issue's acceptance criteria, and run `npm run check`. For visual changes, check the affected interface and capture a real screenshot. Do not invent test results or screenshots.

## Commit and push

Use a Conventional Commit subject, `type(scope): summary`, with an imperative, lowercase summary under 72 characters. Add a short body explaining why, then `Closes #N` and the AI footer. For example:

```text
fix(theme): show the habit button focus ring in dark mode

Make keyboard focus visible when checking in to a habit in dark mode.

Closes #19
AI-Assisted: no
```

If AI helped, replace the final line with these three truthful trailers:

```text
AI-Assisted: yes
AI-Model: model name via tool
AI-Usage: what AI did and what I did myself
```

Use `git add` to stage only your intended files, then `git commit` to write the message. Push your branch with `git push -u origin fix/19-focus-ring`, using your own branch name. See [commit messages and footers](GUIDE.md#commit-messages) for more examples.

## Open a pull request

On GitHub, open a PR from your fork's branch into the original repository's `main`. Use one issue per PR. Fill in the template with these exact headings, once each and in this order:

```markdown
## What changed
## Why
## Linked issue
## Screenshot
## How I tested it
## AI usage
```

Describe the change and why it is needed. Under **Linked issue**, write `Closes #N` with your assigned issue number, and include only one closing issue reference. Under **Screenshot**, embed a real screenshot for a UI change, or write `No UI change`. Under **How I tested it**, list the commands you ran and the steps and results you checked.

Under **AI usage**, select exactly one of None, Assisted, or Mostly generated. For Assisted or Mostly generated, name the tool and model, explain what AI did, and explain what you did yourself. Read every line, make sure you can explain it, and check the confirmation box. AI is allowed; honest disclosure is required. See [AI usage](GUIDE.md#ai-usage) and the [PR examples](GUIDE.md#pull-request-descriptions).

## Checks and review

The intended required checks are `ci` and `pr-policy`. `ci` runs `npm run check`; if it fails, inspect the log, fix the problem locally, rerun the check, and push your changes. The policy check looks for the six filled headings, one linked issue assigned to you, and the AI disclosure and confirmation. It warns about missing `AI-Assisted` commit trailers, but that warning alone does not fail the policy check. Follow the footer rules even when there is only a warning.

If the linked issue is unassigned or assigned to someone else, the policy bot closes the PR. Claim the issue and wait for assignment before reopening it; if someone else owns it, coordinate on the issue instead of taking it over. For other policy failures, read the bot's comment, update the PR description or push the needed changes, and check the result again. If a linked number does not refer to an issue, correct it in the PR description.

Respond to review comments respectfully, make any requested changes, push them to the same branch, and reply to explain what you changed. Ask when feedback is unclear. Once checks and review are complete, a maintainer can merge the PR. Your first merged workflow-compliant PR, including your answer to the reviewer's question, completes the gate.
