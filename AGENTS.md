# Agent instructions

Follow the human's instructions and the current approved phase and publishing restrictions. Do not push, publish, or expand a phase without authorization. Preserve existing work and stay within the assigned files and one-issue scope. Do not make unrelated or unrequested fixes. Never add `.agents/`, `skills-lock.json`, or `PLAN.md` to version control.

Run `npm run check` before reporting work complete. Report any failure or check you could not run honestly. Do not invent screenshots, tests, or results.

## Student contribution work

The following AI disclosure and trailer rules apply to student contribution work only. Existing maintainer and build-phase authorizations are exempt from these student-specific requirements; follow their assigned commit and review instructions.

- Follow [CONTRIBUTING.md](CONTRIBUTING.md) and [GUIDE.md](GUIDE.md). Wait until the student is assigned an issue before implementing it. Keep one issue per PR and use `<type>/<issue>-<slug>` for the branch.
- Use a Conventional Commit subject, `type(scope): summary`, a short body, and `Closes #N`. When AI helped write the commit, end it with truthful `AI-Assisted: yes`, `AI-Model: <model> via <tool>`, and `AI-Usage: <what AI and the student did>` trailers. A commit without AI help ends with `AI-Assisted: no`.
- Fill the PR template's six headings exactly and in order. Link the one assigned issue with `Closes #N`; supply a real screenshot for UI changes or write `No UI change`; describe actual tests.
- In **AI usage**, select exactly one choice. For assisted or mostly generated work, identify the actual tool and model, what AI did, and what the student did. Never invent this information. The student must read and understand every line before confirming the checkbox.
- Help the student respond to review, but leave the student's explanation of their work in their own words.
