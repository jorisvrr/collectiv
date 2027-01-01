# Working on this project

Talk to the founder in Dutch, with "je". Code, comments and technical documents are in English. Be short, and say what is uncertain.

Read `docs/progress.md` first, then the document about the part you change.

## Rules

- **Do not push, merge, publish, deploy, buy, register or create accounts without explicit permission for that action.**
- The design is approved. Do not change, simplify or "improve" an animation, text, order or measurement without asking. A technical limit is a reason to talk, never a reason to lower the quality silently.
- Order of authority: the newest decision of the founder, `approved-copy.md` in the handoff for text, the prototype for appearance and movement, then the rest.
- The folder `COLLECTIV-Development-Handoff` beside this repository is read-only. Nothing from it enters Git, except production assets made by `npm run assets`.
- Do not invent members, partners, quotes, numbers, contact details or legal information. Examples always carry VOORBEELD. New visible text is a proposal: list it in `docs/progress.md`.
- No prices, trial length or plans on the page.
- No secrets in Git. Never ask for a secret in a conversation: the founder writes it in `.env.local`.
- No tracking, external fonts or external scripts. Ask before adding a package that reaches visitors.
- Keep `noindex` until the founder approves publication. The form sends no real messages during development.

## Code

- Next.js changed a lot. Read `node_modules/next/dist/docs/` before using a function of it.
- React delivers the markup once. Everything that moves lives in `src/motion` and writes styles directly. No animation values in React state, and only one `requestAnimationFrame` loop.
- Every scene that starts something also ends it, through the `AbortSignal` of the stage or `dispose()`.
- `src/motion` finds elements by `data-part`, never by class name or by counting children.
- The folder path contains `::`. Because of that `npx` and `node_modules/.bin` do not work here. Use the npm scripts, or `node node_modules/...`.
- Prefer simple code and short comments that explain why.

## Before you call something finished

1. `npm run typecheck`, `npm run lint`, `npm run build`, and the tests of the part you changed.
2. After a change in appearance or movement: the pictures and films in `docs/testing.md`. Look at them yourself. The films found a mistake that all other tests missed.
3. Never change an approved picture or an expectation to make a test pass.
4. Update `docs/progress.md`.
