# COLLECTIV

The membership page of COLLECTIV: one page in Dutch, with a steel object in WebGL that follows the whole story.
Built with Next.js (App Router), React, TypeScript and CSS Modules. The movement is our own code.

**Not published.** The page asks search engines to stay away, and the form sends nothing until both are switched on.

## Start

Needs Node.js 22 or newer.

```bash
npm install
```

```bash
npm run dev
```

| Address                          | Shows                                                 |
| -------------------------------- | ----------------------------------------------------- |
| http://localhost:3000            | The membership page                                   |
| http://membership.localhost:3000 | The same page, at the address it will have later      |
| http://members.localhost:3000    | Reserved for the members' environment: page not found |
| http://site.localhost:3000       | Reserved for the public website: page not found       |

To see it on a phone in the same Wi-Fi network: `npm run build`, `npm run start`, and open `http://<address of this computer>:3000`.

## Commands

| Command                                               | Does                                                             |
| ----------------------------------------------------- | ---------------------------------------------------------------- |
| `npm run dev`                                         | Development server                                               |
| `npm run build`, `npm run start`                      | Production version on this computer                              |
| `npm run typecheck`, `npm run lint`, `npm run format` | Code checks                                                      |
| `npm run test:unit`                                   | Calculations, addresses and the server part of the form          |
| `npm run test`                                        | All tests. Needs a build. See [docs/testing.md](docs/testing.md) |
| `npm run check`                                       | Everything above in a row                                        |
| `npm run assets`                                      | Makes the images and the 3D file again from the handoff folder   |

## Where to change something

| What                                   | File                                 |
| -------------------------------------- | ------------------------------------ |
| Text of the page                       | `src/content/page.ts`, `timeline.ts` |
| News                                   | `src/content/news.ts`                |
| Example businesses                     | `src/content/examples.ts`            |
| City, footer links, sections on or off | `src/config/site.ts`                 |
| Colours, sizes, typeface               | `src/styles/tokens.css`              |
| Domain, search engines, e-mail         | `.env.local`, see `.env.example`     |

## Documentation

- [docs/architecture.md](docs/architecture.md): how the code is organised
- [docs/animations.md](docs/animations.md): every scene, and how to change it safely
- [docs/testing.md](docs/testing.md): tests, comparison with the prototype, checks on a real iPhone
- [docs/decisions.md](docs/decisions.md): choices and differences from the prototype
- [docs/progress.md](docs/progress.md): what is done and what is still needed for publication
- [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md): work of others
