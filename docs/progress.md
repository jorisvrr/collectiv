# Progress

Last update: 1 January 2027. Branch `feat/membership-website`, pushed on 1 January 2027 to the private repository on GitHub. Not merged, not published.

## Finished

- [x] Study of the handoff and the prototype
- [x] Project, assets, content and design tokens
- [x] WebGL2 renderer with recovery, release of memory and adaptive resolution
- [x] All sections and animations, from loading to the interactive footer
- [x] Contact form with checks, protection and a safe test mode
- [x] Addresses for three parts of the domain, security headers, `noindex`
- [x] Responsive, reduced motion, without WebGL, without JavaScript
- [x] Automatic tests, comparison of pictures and films, performance on a Mac
- [x] Documentation
- [x] New large text after the timeline, asked for by the founder: text, composition, timing and alignment ([decisions.md](decisions.md))

## Next step

1. Check the page on a real iPhone: steps in [testing.md](testing.md).
2. Keep the repository on GitHub private. It contains the portrait, the signature and this list. Every next push needs permission.

## Needs approval of the founder

All visible text is approved. List new text here until the founder agrees.

Still to look at: the small differences from the prototype in [decisions.md](decisions.md).

## Needed before publication

- [ ] The name must be checked (P-72). This blocks publication
- [ ] Choice of domain and hosting
- [ ] Telephone number or e-mail address. The approved error message says "bel of mail me direct", and there is nothing to call or mail yet
- [ ] Privacy statement, legal name and registration number. The footer now says that the statement follows
- [ ] E-mail service for the form, in the settings of the host
- [ ] Primary sources for 1962 and 2004 in the timeline
- [ ] Maker of the portrait, and a public version of the signature that differs from the one on contracts
- [ ] Right to use the photograph of the painting of 1611
- [ ] Check of the emblem and favicon for similar logos
- [ ] Address of Instagram
- [ ] Check on a real iPhone, iPad, Android and Windows
- [ ] Explicit permission. Only then `SITE_INDEXABLE=true`

## Known limits

- On very large 5K screens the object is calculated at a lower resolution while it moves. At rest it is sharp.
- The limit on form messages counts for each server. Choose an extra limit at the host when the page runs on several servers.
- Examples of businesses and news are invented and carry VOORBEELD. Replace them when there are real members.
