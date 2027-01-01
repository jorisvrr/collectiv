# Decisions

Numbers such as D-91 refer to `decisions.md` in the handoff. Newest first in importance, not in time.

## Changes by the founder after the handoff

These replace the handoff. The handoff itself is read-only and still shows the old version.

| Date           | Decision                                                                                                                                                                       | Replaces                                                                                           |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| 1 January 2027 | The large text after the timeline is "Jouw volgende gast / is misschien al vaste gast / bij een ander." The explanation below it is gone                                       | "Hoeveel ondernemers ken je goed genoeg om te bellen?" and "Voor advies, een nieuwe samenwerking…" |
| 1 January 2027 | Every line of it stays in the middle of the screen during the whole animation, also with a pointer. About 35% smaller, first line light and white, the others medium and cream | Lines with indents, and words that flew in from Vandaag                                            |
| 1 January 2027 | Blue Hour is the reference for scale, calm and timing. The black around the text is part of the design                                                                         |                                                                                                    |
| 1 January 2027 | Vandaag says "Bijna iedere ondernemer staat online. Toch komen nieuwe gasten nog vaak op aanraden van iemand die ze kennen." It leads to the large text                        | "Bijna iedere ondernemer staat online, met foto’s, beoordelingen en een nummer om te bellen."      |

Approved on 1 January 2027, as an addition to the approved copy:

| Where                                              | Text                                                                                     |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Form, telephone number or e-mail address not valid | Controleer je telefoonnummer of e-mailadres.                                             |
| Form, text too long                                | Deze tekst is te lang.                                                                   |
| Form, while sending                                | Je bericht wordt verstuurd.                                                              |
| Menu on a phone                                    | Kennismaken                                                                              |
| Page not found                                     | Deze pagina bestaat niet. Terug naar het begin                                           |
| Title and description for search engines           | COLLECTIV. Een lidmaatschap voor zelfstandige ondernemers uit verschillende vakgebieden. |

Chosen while building the large text, and open to change:

- The first line lights up from the middle to both sides. From left to right, the visible part would stand left of the middle for a while.
- On a phone the second line breaks after "al". Three lines fit, but leave too little black beside them.
- At the pointer the cream words become less heavy than the white line (130 and 240 extra). Their places are fixed, and heavier letters would touch each other.
- The section is 0.6 steps (0.4 screen) longer, for reading time.
- The object moves to the middle before it goes dark, so the text lights up in its place.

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

| Difference                                                      | Reason                                               |
| --------------------------------------------------------------- | ---------------------------------------------------- |
| Sources in the credits are links, underlined                    | Required by the handoff and the licences             |
| "VOORBEELD" on the back of a card is #666662                    | The original grey had too little contrast            |
| Benefits are headings (`h3`) with a button                      | Screen readers. Same appearance                      |
| The carousel waits while the keyboard is used in it             | Otherwise the focused card drifts away               |
| Without WebGL the still picture leaves during the timeline      | It covered the text of 1993 and 1998                 |
| Turning a phone keeps the place on the page                     | In the prototype the reader ended at another section |
| 8 pixels between the two labels of a news card                  | On a phone in landscape they touched                 |
| Page without JavaScript, and after an error                     | Did not exist. Same style, everything readable       |
| A wrong telephone number or e-mail address gets its own message | Server and browser check both. Text approved         |
