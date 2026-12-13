# CLAUDE.md

This file holds only what you can't learn from the code. Don't add a map of the folders or a list of commands: read the code, `package.json` and `.github/workflows/` instead. If a rule can be checked by oxlint, TypeScript, Jest or CI, put it there and not here (that is why arrow functions and "sessionStorage, never localStorage" are lint rules, not lines in this file).

## How Vadym wants the code

- Components only render. State, effects and event handlers go into a custom hook in `src/hooks/`; pure logic goes into `src/lib/` and gets unit tests. When a component starts to hold logic, move it out.
- Types live in `src/types/`, one file per domain (`segment`, `caret`), and are imported from there. Only a component's own props type stays in the component file, and only while no other file uses it. Before adding a type, check `src/types/` for one that already fits.
- Tests use Jest, not Vitest. They live in the top-level `test/` folder, mirroring `src/` (`src/lib/x.ts` → `test/lib/x.test.ts`), never next to the code. A test placed in `src/` is silently not run.
- Keep coverage at 95% or more; CI fails below the thresholds in `jest.config.js`.
- npm only (no pnpm or yarn here). Don't add a dependency without saying why.

## Product decisions

- No limits on characters or number of tags. Long content wraps; the field has a max height and scrolls vertically.
- The field is multi-line: typed text is an inline `contentEditable` span right after the tags. A single-line input is the fallback only if multi-line can't be made reliable.
- Auto-scroll only after a tag is inserted or when the caret moves to a line that is out of view, never on every keystroke.
- jsdom can't show caret and scroll bugs (Safari returns empty caret rects in an empty `contentEditable`). Check such fixes in a real browser against `npm run dev` before calling them done.

## How to work with Vadym

- Reply in English, even when Vadym writes in Ukrainian, unless Vadym asks for Ukrainian.
- Questions and investigations are read-only. When asked why something happens or how something works, read the code, run it if needed, and report what you found. Change nothing until a change is requested.
- Before a non-trivial change, state a short plan. Keep each PR to one topic.
- Before saying a task is done, run the same checks as `.github/workflows/ci.yml` and report failures as they are.
