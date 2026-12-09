# QA checklist (per region)

Test at 1500 px, 768 px and 375 px (DevTools → device mode). Reload with Ctrl+F5 after data changes.

## On load
- [ ] The initial language is the region's (co → Spanish, ch-fr → French, tw → Chinese, uk → English).
- [ ] No flash of English before the translation, and no loading screen.
- [ ] The hero "100" plays its zoom-in animation.
- [ ] The selector shows the right language ("ES | Español", "FR | Français"…).

## "Get started with Gallagher" button
- [ ] Goes to the region's home page (US → `https://www.ajg.com/home/`).
- [ ] Works with the keyboard (Tab + Enter).

## Footer
- [ ] Number, text and URL of the links match `regions.json` (labels in the region language).
- [ ] No stray "|" dividers at the start or end of a line (check 375 px especially).
- [ ] Regions with more links than slots: a `console.warn` appears and the first links are shown (until the Ceros changes are made).
- [ ] Social links: only the region's. No social links → "Find us on social media" is hidden.

## Language switch
- [ ] Picking another language: loading screen, translated texts, footer labels in that language (URLs do not change).
- [ ] The hero intro replays as on first load: panels wipe in, the "100" zooms in, the headings slide in. No small "100" stays on screen during the zoom, and there is no pause with an empty hero.
- [ ] The page URL does not change (no jump to `#`).
- [ ] Going back to the region language uses the regional variant (e.g. es-co).

## Everything else (same as before)
- [ ] Mobile: clicking a decade scrolls the timeline and moves the dot; swiping snaps to a card. (At 768 px and 1500 px the decades bar does not exist in Ceros.)
- [ ] Language dropdown scrolls internally.
- [ ] Hero and timeline take the full screen height.

## Console
- [ ] No errors. No `[Gallagher 100]` logs other than expected warnings. For details add `data-g100-debug="true"` to the container.
