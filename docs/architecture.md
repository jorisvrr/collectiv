# Architecture

## In one view

```text
request ─ proxy.ts ─ which address? ─ /membership  (this page)
                                      /members, /site  (reserved, page not found)

/membership ─ React on the server: all text and markup, complete without JavaScript
                └ Experience (browser) ─ startExperience() ─ one loop ─ scenes ─ styles and canvas
```

React delivers the page once. After that the code in `src/motion` owns the movement. They share only the markup: scenes look for elements with `data-part`.

## Folders

| Folder                        | Contains                                                                                            |
| ----------------------------- | --------------------------------------------------------------------------------------------------- |
| `src/app`                     | Addresses, metadata, `robots.txt`, page not found, the server action of the form                    |
| `src/components/sections`     | One folder for each part of the page, with its own CSS Module                                       |
| `src/components/layout`, `ui` | Header, fixed layers, and small building blocks such as labels and photos                           |
| `src/content`                 | All text, news, examples, credits and the signature. No text in components                          |
| `src/config/site.ts`          | City, links, and switches for sections                                                              |
| `src/motion/core`             | Loop, screen size, pointer, curves, springs, image loading, keeping the place after a resize        |
| `src/motion/scenes`           | One file for each scene                                                                             |
| `src/motion/steel`            | The WebGL2 renderer, shaders, camera, 3D data and adaptive resolution. Knows nothing about the page |
| `src/server/contact`          | Form on the server: limits, delivery                                                                |
| `src/lib`                     | Shared by server and browser: addresses, security headers, rules of the form                        |
| `src/styles`                  | `tokens.css` (colours, sizes, layers) and global styles                                             |
| `src/assets`                  | Images, typeface and `steel.bin`. Imported, so every file gets a name with a fingerprint            |
| `scripts`                     | `prepare-assets.mjs` makes the assets from the handoff                                              |

## Server and browser

Almost everything is a Server Component. In the browser run only `Experience`, `InlineScript` and `ContactForm`.

The HTML class tells which version is visible:

| Class on `html` | Meaning                                         |
| --------------- | ----------------------------------------------- |
| `rm`            | Static page: no JavaScript, or something failed |
| `js loading`    | Counter                                         |
| `js`            | Everything moves                                |
| `js rm`         | Reduced motion                                  |

The server sends `rm`. A small script in the page changes it before the first picture, and changes it back after 15 seconds if the other scripts never arrive. An error in the movement also leads to the static page, never to an empty screen.

## One frame

`Loop` calls everything in a fixed order: screen position, `Opening`, the scenes, and finally `SteelObject`. The order matters: a scene may read what an earlier scene decided in the same frame. Shared decisions (angle of the plates, open benefit, progress of the large text) are in `Story`.

`layout()` measures after a start or resize, `update()` runs every frame and avoids reading the layout. The loop stops while the tab is hidden.

## The object

- WebGL2, seven plates, one shader. Light comes from six lamps that are calculated exactly, with shadows and reflections by rays in the shader.
- `steel.bin` (90 KB) contains geometry, light tables and noise. `data.ts` unpacks it.
- **Region**: only the rectangle around the object is calculated, in steps of 64 pixels (`region.ts`).
- **Averaging**: when nothing moves, 26 pictures are averaged. After that nothing is drawn until something changes.
- **Adaptive resolution** (`quality.ts`): a slow device calculates fewer pixels while something moves. At rest it is always full resolution. `Cadence` measures what the screen can do, so low power mode on an iPhone (30 frames per second) is not mistaken for a slow device.
- **Memory**: buffers are released four seconds after the object leaves the screen.
- **Lost context**: `surface.ts` shows the still picture and builds a new renderer when the context returns.
- **No WebGL2**: a still picture takes its place. It leaves during the timeline, where the object falls apart and a single picture would cover the text.

## Form

Browser and server use the same Zod rules (`lib/contact-form.ts`). The server action (`server/contact/submit.ts`) then checks: hidden field, time since opening, repeated message, number of messages. After that it delivers.

| `CONTACT_DELIVERY`   | Result                                             |
| -------------------- | -------------------------------------------------- |
| empty, no domain     | Test: nothing is sent, and the page says so        |
| `test`               | The same, also with a domain                       |
| `smtp`               | E-mail through any service                         |
| empty, with a domain | Error message. A message never disappears silently |

Nothing is stored. Logs contain no personal data. Limits are kept in the memory of one server: with several servers each has its own count (see decisions).

## Addresses

`lib/hosts.ts` chooses by host name. Without `SITE_DOMAIN` every address shows the membership page, except `members.` and `site.`. With a domain only `membership.<domain>`, `members.<domain>`, `<domain>` and `www.<domain>` exist, and everything else is page not found.

## Later

- **News from a database**: replace the array in `content/news.ts` by a function with the same type.
- **Real members**: replace `content/examples.ts` and remove `example`.
- **Members' environment**: build it in `src/app/members`. Authentication belongs in that part, not in `proxy.ts` alone.
- **Scroll library or Three.js**: only `core/viewport.ts` reads the scroll position, and only `steel/` draws in 3D.
