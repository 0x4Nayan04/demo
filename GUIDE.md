# Contributor guide

This guide is for students working on Focus Streak. Read it before you open a pull request.

## Etiquette

- Read the issue first. Make sure you understand the task before you write code.
- Comment `/claim` on the issue, then wait until you are assigned. Do not start the work early.
- Ask questions on the issue so the answer is visible to everyone.
- Leave an issue alone if someone else has claimed it or is assigned to it.
- Be patient while your pull request is in review.
- Respond to review feedback. Update the code, then reply on the pull request.
- Do not ping the maintainer again and again. One polite reminder is enough if a review has gone quiet for several days.
- Open one pull request per issue. Do not bundle several issues into one pull request.

## Branch names

Name your branch `type/issue-slug`.

Example: `feat/11-longest-streak`

The number is the issue number. The slug is a few words from the issue title.

Use one of these types:

- `feat` for a new feature
- `fix` for a bug fix
- `docs` for documentation
- `test` for tests
- `chore` for upkeep that is not a feature or a bug fix

## Commit messages

Use this subject line:

```text
type(scope): summary
```

Rules:

- Write the summary in the imperative mood, as in "add longest streak" or "fix timer reset".
- Keep the subject under 72 characters.
- Leave a blank line, then write a short body that says why you made the change.
- End the message with a footer. Include `Closes #N`, where `N` is the issue number.

Scopes: `habits`, `timer`, `history`, `storage`, `ui`, `docs`, `ci`.

Example with no AI:

```text
fix(timer): keep the session after refresh

A refresh wiped the timer because the session lived only in memory.

Closes #14
AI-Assisted: no
```

Example when you used AI (see the footer rules below):

```text
feat(habits): show the longest streak

The page showed the current streak only, so a shorter recent run hid a student's best run.

Closes #11
AI-Assisted: yes
AI-Model: Claude Sonnet via Cursor
AI-Usage: The model drafted the streak helper. I wrote the UI, the tests, and the empty state.
```

## Pull request descriptions

A good description has these headings, in this order:

- What changed
- Why
- Linked issue
- Screenshot
- How I tested it
- AI usage

### A feature

Bad:

```text
Added longest streak. Looks good. Please merge.
```

Good:

```text
### What changed
The habits page shows the longest streak next to the current streak.

### Why
Students could see today's streak but not their best run, so it was hard to tell if they were improving.

### Linked issue
Closes #11

### Screenshot
Habits page with a current streak of 3 and a longest streak of 12.

### How I tested it
Marked three days complete on a habit whose best run was 12. Confirmed the longest streak stayed 12. Ran `npm run check`.

### AI usage
Assisted. Cursor with Claude Sonnet drafted the streak helper. I wrote the component, the tests, and the empty-state copy. I can explain every line.
```

### A bug fix

Bad:

```text
fixed the timer
```

Good:

```text
### What changed
Refreshing the page no longer clears a focus session that is still running.

### Why
The timer lived only in memory, so a refresh looked like the session had never started.

### Linked issue
Closes #14

### Screenshot
Timer still showing 12:40 after a browser refresh.

### How I tested it
Started a focus session, waited until 12:40, refreshed, and confirmed the same time and the same session were still there. Ran `npm run check`.

### AI usage
None. I did not use an AI tool on this change. I can explain every line.
```

### A test

Bad:

```text
added some tests
```

Good:

```text
### What changed
Added a test that a finished focus session is saved in history.

### Why
Nothing checked that a completed session actually landed in history, so a storage mistake could ship unnoticed.

### Linked issue
Closes #18

### Screenshot
Not needed. This pull request only adds a test.

### How I tested it
Ran `npm run check`. The new test fails if the session is missing from history and passes when it is saved.

### AI usage
Mostly generated. GitHub Copilot with GPT-5 wrote the first draft of the test. I renamed the case, added the empty-history check, and ran it myself. I can explain every line.
```

## AI usage

These rules are for students.

You may use AI. You may not hide that you used it.

On every pull request, pick one label:

- **None.** You wrote the change yourself.
- **Assisted.** You used AI for part of the work, and you wrote or rewrote the rest.
- **Mostly generated.** AI wrote most of the change, and you reviewed it and made it correct.

For Assisted and Mostly generated, say all of this:

- The tool and the model name.
- What the AI did.
- What you did yourself.
- That you can explain every line.

Bad disclosure:

```text
used AI
```

Good disclosure:

```text
Assisted. Cursor with Claude Sonnet drafted the streak helper. I wrote the component, the tests, and the empty-state copy. I checked the result against issue #11. I can explain every line.
```

## Commit footer

If you used AI, end the commit message with:

```text
AI-Assisted: yes
AI-Model: model name via tool
AI-Usage: one sentence
```

`AI-Usage` is one sentence about what the AI did and what you did.

If you did not use AI, the commit still ends with:

```text
AI-Assisted: no
```

Put `Closes #N` above that line.

## Review questions

A reviewer may ask you one question about a specific line in your pull request. Answer it in your own words. Being able to answer is part of passing. If you cannot explain that line, learn it before you reply.
