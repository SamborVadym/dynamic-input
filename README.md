# Dynamic Input

**Live demo:** https://samborvadym.github.io/dynamic-input/

A text input that lets you insert tags (chips) at the cursor position, mixing free text and tags in one field.

- Click a tag below the field to insert it where the cursor is; the text after the cursor stays editable.
- Backspace at the start of the field removes the previous tag, or pulls the previous text back into the field one character at a time.
- Remove any tag with its × button, or reset everything with **Clear all**.

## Stack

Vite 8, React 19, TypeScript (strict), Tailwind CSS 4, Jest + Testing Library, oxlint.

## Structure

- `src/components/DynamicInput.tsx` renders only, no logic.
- `src/hooks/useDynamicInput.ts` holds state, focus/cursor handling and event handlers.
- `src/lib/caret.ts` caret helpers for the inline editable span; `src/lib/text.ts` text helpers.
- `src/lib/segments.ts` pure functions (insert tag, backspace, remove, serialize).

Tests live in `test/`, which mirrors `src/` (e.g. `src/lib/caret.ts` → `test/lib/caret.test.ts`): pure logic, the hook via `renderHook`, the component and the demo app via Testing Library. Shared setup is in `test/setup.ts`.

## Scripts

```bash
npm install
npm run dev        # dev server
npm run lint       # oxlint
npm run typecheck  # tsc -b
npm test           # jest
npm run test:coverage  # jest with coverage (fails below 95%)
npm run build      # typecheck + production build
```

Requires Node `^20.19.0 || >=22.12.0`.

## Usage

```tsx
import { DynamicInput } from './components/DynamicInput'
import { toTemplate } from './lib/segments'

<DynamicInput
  tags={['React', 'CSS']}
  onChange={(segments) => console.log(toTemplate(segments))} // "Hello {{React}} world"
/>
```

`onChange` receives the full value as an array of `{ id, type: 'text' | 'tag', value }` segments, including the text still being typed.
