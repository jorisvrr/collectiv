# Testing

## Automatic tests

```bash
npm run build
```

```bash
npm run test
```

| Group              | Checks                                                                                                                                                                                                                                                    | Start one group                                     |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `unit`             | Curves, region of the object, addresses, form on the server with a local mail server                                                                                                                                                                      | `npm run test:unit`                                 |
| `desktop`          | Loading, object, navigation, benefits, timeline, dial, search field, large text, cards, news, form, questions, footer                                                                                                                                     | `npm run test -- --project=desktop`                 |
| `phone`            | Tapping, menu, browser bar, turning the phone                                                                                                                                                                                                             | `npm run test -- --project=phone`                   |
| `conditions`       | 13 screen sizes, the alignment of the large text on 11 sizes, 200% zoom, accessibility (axe), keyboard order, approved text, security headers, addresses, no JavaScript, no WebGL, lost context, released memory, slow and broken downloads, layout shift | `npm run test -- --project=conditions`              |
| `safari`, `iphone` | The most important parts in the engine of Safari                                                                                                                                                                                                          | `npm run test -- --project=safari --project=iphone` |

Install the browsers once with `node node_modules/@playwright/test/cli.js install chromium webkit`.

The tests use real time and the graphics card. On a busy computer or an almost empty battery they can fail without a fault in the page. Run the group again on a quiet computer before you look for a cause.

Every browser test also fails on an error in the console or a request to another website.

## Comparison with the prototype

The tools read the approved pictures and films from the handoff folder and never change it. Results go to `tests/visual/output`, outside Git. Start a production server first: `npm run start -- -p 3100`.

Pictures, for `desktop`, `tablet` and `phone`, and with `--reduced`:

```bash
node tests/visual/capture.mjs --view desktop --gpu --scale 2 --url "http://localhost:3100/?q=1"
```

```bash
node tests/visual/compare.mjs --view desktop
```

Films, for `desktop` and `phone` (needs `ffmpeg`):

```bash
node tests/visual/record.mjs --view desktop --gpu --url "http://localhost:3100/?q=1"
```

Look at the pictures and the sheets yourself. The films found a wrong order of the plates on a card, which all other tests missed.

### Result of 1 January 2027

| Compared                                                      | Result                                                   |
| ------------------------------------------------------------- | -------------------------------------------------------- |
| Films desktop, 11 films with 2616 frames                      | Average 0.02 to 0.35% difference in brightness per frame |
| Films phone, 8 films, with the prototype on the same computer | Average 0.00 to 0.24%                                    |
| Pictures desktop, 47                                          | At most 2.39% different pixels                           |
| Pictures tablet, 45                                           | At most 1.68%, footer 4.0%                               |
| Pictures phone, 45                                            | At most 1.76%, footer 7.2%                               |
| Reduced motion, 36                                            | At most 2.21%, two exceptions below                      |

The large text was changed afterwards on purpose, so these always differ now: pictures `28` to `34` and `51`, and film 07. Compare them with `docs/decisions.md`, not with the approved pictures. The tools look at everything after this section a little lower on the page, because the section became longer. After the change all other pictures (desktop, tablet, phone, and reduced motion on desktop and phone) and films 06, 08 and 09 were compared again. Nothing else changed. These numbers are higher than in the table, without a visible difference:

- Reduced motion: `35-who-we-look-for` on a phone 3.6%, and `45-footer` on desktop 3.0%. They stand up to one pixel higher or lower, because the section before them has another height.
- Film 06 on a phone: 0.68% on average against the approved film, because of the brightness of the object, explained below. The table compares with the prototype on the same computer.

What remains, and why:

- **Grain and filings**: the grain is random, and the steel filings behind the large text keep moving.
- **Footer on phone and tablet**: the computer that made the approved pictures rounded the lines of text differently, so the page was 20 pixels shorter there. The prototype on this computer gives the same picture as the website: 0.00%.
- **Brightness of the object in the approved phone films**: made with software rendering. The prototype on this computer is equal to the website.
- **Reduced motion, `39-news-card-turned`**: the approved picture shows a card that is not turned. In the prototype itself a click turns it, just as in the website, so the picture was taken too early.
- **News in film 09**: the carousel moves by itself and started at another moment.

One check of the prototype itself fails now and then ("scrolling back reverses the text"): it reads the colours before they have settled. Neither the check nor the prototype was changed.

## Performance

Measured on a MacBook with an M3 Pro, Chrome, while scrolling through the whole page in 10 seconds.

| Screen                | Website                                     | Prototype                              |
| --------------------- | ------------------------------------------- | -------------------------------------- |
| 1440 x 810, Retina    | 60 frames per second, 11 of 587 frames late | 12 of 587                              |
| 1920 x 1080, Retina   | 34 of 557 late                              | 48 of 540                              |
| 2560 x 1440, Retina   | 30 of 551 late, resolution 64% while moving | 7 of 589, resolution 64%, also at rest |
| 390 x 844, phone size | 60 frames per second, none late             | none late                              |

- Scripts take about 0.5 ms of each frame.
- JavaScript 185 KB, typeface 47 KB, object 90 KB, images 511 KB, all compressed.
- Memory stays the same after scrolling up and down five times and after four restarts.
- Nothing is drawn while nothing changes.

## Not tested yet: a real iPhone

The engine of Safari was tested on a Mac. That does not show the speed, heat and battery of a real phone.

1. Connect the iPhone and the Mac to the same Wi-Fi.
2. On the Mac: `npm run build`, then `npm run start -- -p 3100`.
3. Find the address of the Mac in System Settings, Wi-Fi, Details.
4. On the iPhone, open `http://<address>:3100/?debug`. The corner shows the frames per second and the resolution.
5. Scroll slowly and fast through the page. Write down the numbers at the hero, the timeline, the large text and the warm object at "We beginnen met vijf ondernemers".
6. Turn the phone halfway. The same part must stay on the screen.
7. Switch on low power mode. It shows 30 frames per second, and the resolution must stay at 100%.
8. Put Safari in the background for a few minutes and return. The object must come back by itself.
9. Open the form and check that the keyboard does not cover the fields.
10. Try it once with Reduce Motion, in Settings, Accessibility, Motion.

Good: 50 frames per second or more, and a phone that does not become hot within five minutes.

Also not tested: a real iPad, Android, Windows with Edge and Firefox, and a screen reader by ear. Names, order and roles for screen readers were tested automatically.
