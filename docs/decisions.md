# Decisions

Numbers such as D-91 refer to `decisions.md` in the handoff. Newest first in importance, not in time.

## Technical choices

| Choice                                                                       | Why                                                                                                                                 | Consequence                                                                                         |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Next.js, React, TypeScript strict, CSS Modules, own renderer and movement    | Approved, D-89 to D-92                                                                                                              | No Three.js, GSAP, Lenis or Tailwind                                                                |
| Zod in the form (`zod/mini`)                                                 | Asked for in the assignment. The handoff named only Next.js and React for visitors, and the newest instruction wins                 | A few KB extra                                                                                      |
| Region rendering                                                             | The prototype calculated the full screen. Only the area of the object is needed                                                     | Same picture, less work                                                                             |
| Adaptive resolution returns to full sharpness                                | The prototype stayed blurred after one slow moment, also at rest                                                                    | On a 5K screen one extra attempt costs a few slow frames                                            |
| Scripts inside the page are allowed in the security policy (`unsafe-inline`) | Next.js needs them in a page that is prepared in advance. A secret for each visit would make every request slower and block caching | Acceptable: the page shows no text from visitors. Reconsider when members can log in                |
| Limits of the form in memory                                                 | No database or external service needed                                                                                              | Each server counts separately. With serverless hosting, add the limit of the host or a shared store |
| `robots.txt` allows reading                                                  | Only a crawler that reads the page sees `noindex`                                                                                   | Correct as it is, do not "fix" it                                                                   |
| A second script check of 15 seconds                                          | A broken download must not leave a counter forever                                                                                  | The static page appears                                                                             |
| Hosting stays open                                                           | D-92                                                                                                                                | Only standard Node.js. Nothing of one provider                                                      |
| Generated `AGENTS.md` is off                                                 | `CLAUDE.md` contains the rules, and an upgrade is a decision of its own                                                             |                                                                                                     |

## Differences from the prototype

Each one is small and has a reason. Everything else is equal: see the results in `testing.md`.

| Difference                                                      | Reason                                                |
| --------------------------------------------------------------- | ----------------------------------------------------- |
| Sources in the credits are links, underlined                    | Required by the handoff and the licences              |
| "VOORBEELD" on the back of a card is #666662                    | The original grey had too little contrast             |
| Benefits are headings (`h3`) with a button                      | Screen readers. Same appearance                       |
| The carousel waits while the keyboard is used in it             | Otherwise the focused card drifts away                |
| Without WebGL the still picture leaves during the timeline      | It covered the text of 1993 and 1998                  |
| Turning a phone keeps the place on the page                     | In the prototype the reader ended at another section  |
| 8 pixels between the two labels of a news card                  | On a phone in landscape they touched                  |
| Page without JavaScript, and after an error                     | Did not exist. Same style, everything readable        |
| A wrong telephone number or e-mail address gets its own message | Server and browser check both. The text is a proposal |
