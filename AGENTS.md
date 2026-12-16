# Agent Rules

Project rules live in `.agents/rules/*.md` — that directory is the single
source of truth for every coding agent working in this repo (Kilo loads
it via `instructions` in `kilo.json`, and this file is the entry point
for agents that look for `AGENTS.md`).

Read the relevant rule file before acting in its area:

| Rule file               | Read it before                                          |
| ----------------------- | ------------------------------------------------------- |
| `.agents/rules/git.md`        | any git operation (stash is forbidden, commit/push policy) |
| `.agents/rules/timeouts.md`   | running any shell command (shortest timeout that covers it) |
| `.agents/rules/uncertainty.md`| making claims about behavior, or working from partial code reading (ask vs guess, verified vs assumed) |
| `.agents/rules/react.md`      | touching hooks or effects (never lie about dependencies) |
| `.agents/rules/style.md`      | writing any text output (no mdashes)                    |
| `.agents/rules/teaching.md`   | teaching or walking the user through code step by step   |
| `.agents/rules/memory-bank.md`| memory-bank work, session continuity, or project history questions |

Edit rules only in `.agents/rules/`, never by copying them here — this
index exists so every agent finds the rules without the user having to
remember which tool needs what.

Skills live in `.agents/skills/<name>/SKILL.md` (Kilo loads them via
`skills.paths` in `kilo.json`):

- `add-screen` — creating or restyling screens and UI components
  (design tokens, navigation, lint/verify steps).
- `wrap-up-session` — cleanup after finishing a task (background
  processes, temp files, tree state) before handoff or memory work.
