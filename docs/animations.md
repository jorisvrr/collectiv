# Animations

All formulas come unchanged from the approved prototype, except the large text, which the founder changed afterwards (`docs/decisions.md`). Distances are parts of the screen height, so they keep the same rhythm on every screen. Change a number only after approval, and compare films afterwards (`docs/testing.md`).

## Basics

| Function              | Use                                                                             | File             |
| --------------------- | ------------------------------------------------------------------------------- | ---------------- |
| `follow(a, b, dt, k)` | Moves smoothly to a target, independent of the frame rate. Larger `k` is faster | `core/easing.ts` |
| `io(x)`               | Slow, fast, slow between 0 and 1                                                | `core/easing.ts` |
| `settle(x)`           | A plate that falls into place, 6.2% past its end                                | `core/easing.ts` |
| `spring(...)`         | Plates after a click, and the camera after dragging                             | `core/spring.ts` |

Scrolling is normal scrolling of the browser. Scenes only follow it. Nothing catches the wheel or a finger, except dragging the timeline with a mouse.

## Scenes

| Scene                 | File                                | Moves by                                | Notes                                                                                                     |
| --------------------- | ----------------------------------- | --------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Loading               | `opening.ts`                        | Real progress, at least about 2 seconds | 000 to 100. The object grows from the small picture                                                       |
| Hero and introduction | `hero.ts`, `introduction.ts`        | Scroll                                  | Letters turn into view around their own axis, and turn away from the pointer                              |
| Object                | `steel-object.ts`                   | Scroll, pointer, drag                   | Chooses the pose: hero, benefits, timeline or invitation                                                  |
| Benefits              | `benefits.ts`                       | Scroll and click                        | Each benefit has its own arrangement of the plates                                                        |
| Text that lights up   | `lit-text.ts`                       | Scroll                                  | Word by word, in both directions                                                                          |
| Timeline              | `timeline.ts`, `rail.ts`, `rule.ts` | Scroll, drag                            | `rail.ts` translates scrolling into distance, with a brake at Vandaag and a speed of exactly 0 at the end |
| Dial, 1962            | `dial.ts`                           | Itself, drag, press                     | Dials 1962 until somebody uses it                                                                         |
| Search field, 1998    | `search-demo.ts`                    | Itself, typing                          | Stops for good when somebody uses it                                                                      |
| Bars, 2004 and 2021   | `bars.ts`                           | Arrival of the moment                   |                                                                                                           |
| Vandaag               | `today.ts`                          | Scroll                                  | Stands still for about 2.2 screens                                                                        |
| Large text            | `large-text.ts`, `filings.ts`       | Scroll, pointer                         | Always centred, see below. 6.2 steps of 0.64 screen                                                       |
| Example cards         | `members.ts` and CSS                | Mouse, tap, keyboard                    | The plate nearest to the pointer turns first                                                              |
| News                  | `carousel.ts`                       | Itself, drag, buttons, arrows           | Waits while somebody looks, turns a card or uses the keyboard                                             |
| Signature             | `signature.ts` and CSS              | Once, when visible                      | Eleven strokes in writing order                                                                           |
| Navigation            | `navigation.ts`                     | Click                                   | A far jump fades out and in, so nobody flies through the page                                             |
| Footer                | `wordmark.ts`                       | Pointer                                 | The name as a field of bars                                                                               |
| Labels                | `labels.ts`                         | Pointer, entrance                       | Letters make one turn                                                                                     |

## The large text

Progress `q` counts in steps of 0.64 screen.

| Step        | What happens                                                                          |
| ----------- | ------------------------------------------------------------------------------------- |
| 0 to 0.8    | Vandaag leaves. The object moves to the middle and goes dark, until 1.3               |
| 0.9 to 1.4  | The whole sentence appears very dark, at its final place                              |
| 1.05 to 2.1 | The first line lights up from the middle to both sides                                |
| 1.85 to 2.9 | The other words light up one by one                                                   |
| 2.9 to 5    | Nothing moves. Only the pointer works: 1.3 screens to read                            |
| 5 to 5.95   | The words drift apart and fade. The text is gone before the screen scrolls on, at 6.2 |

How the lines stay in the middle:

- `place()` decides all places once, from the visible ink of each line. Light is only opacity, so nothing is ever added or removed.
- Every letter hangs on its own centre. A heavier letter grows to both sides and does not push its neighbours.
- While drifting apart, every gap in a line grows equally, and the lines move away from the middle line in pairs.
- On a phone the text follows the visible middle when the browser bar hides.

`tests/e2e/conditions/large-text.spec.ts` measures this on eleven sizes, in every frame, with a moving pointer.

## Reduced motion

With this setting every scene shows its final state. No pinned sections, no letters that arrive, no carousel that moves by itself, all benefits open. The object stands still until somebody uses the pointer. Changing the setting while the page is open starts everything again.

## Adding a scene

1. Give the elements a `data-part`.
2. Write a class that implements `Scene` (`layout`, `update`, `dispose`, all optional) and add it in `experience.ts`, in the right place in the order.
3. Use `frame.now` and `frame.dt`, never `Date.now()` or a timer. The comparison tools control that clock.
4. Pass `signal` to every listener.
5. Decide what reduced motion and the page without JavaScript show.

## Tools in the address

| Address  | Effect                                                      |
| -------- | ----------------------------------------------------------- |
| `?debug` | Frames per second, resolution and canvas size in the corner |
| `?nogl`  | Still picture instead of the object                         |
| `?q=1`   | Fixed resolution, for comparisons                           |
