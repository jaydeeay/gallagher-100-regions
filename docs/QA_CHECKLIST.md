# QA checklist (per region)

Test at 1500 px, 768 px and 375 px (DevTools → device mode). Reload with Ctrl+F5 after data changes.

## On load
- [ ] The region is the page's (same snippet on every page): `window.g100.region` in the console.
- [ ] The initial language is the region's (co → Spanish, ch-fr → French, tw → Chinese, uk → English).
- [ ] UK (`en-gb`): "honour" (Since 1927 and closing statement) and "organisations" (Built around you).
- [ ] No flash of English before the translation, and no loading screen.
- [ ] The hero "100" plays its zoom-in animation.
- [ ] The selector shows the right language ("ES | Español", "FR | Français"…).

## "Get started with Gallagher" button
- [ ] Goes to the region's home page (US → `https://www.ajg.com/home/`).
- [ ] Works with the keyboard (Tab + Enter).

## Footer
- [ ] Number, text and URL of the links match `regions.json` (labels in the region language).
- [ ] No stray "|" dividers at the start or end of a line (check 375 px especially).
- [ ] The last link is the Cookie Policy, in the region language.
- [ ] Peru shows its 10 links plus the Cookie Policy. No `console.warn` about footer slots.
- [ ] The "Do Not Sell or Share My Personal Information - US Residents" link from Ceros stays at the end of the row, with a divider before it.
- [ ] Cookie Policy on ajg.com (Sitecore): opens the CookieReports panel, as the link in the site footer does, and the page does not navigate. Without CookieReports (test site): the policy page opens in a new tab.
- [ ] Social links: only the region's. No social links → "Find us on social media" is hidden.

## Language switch
- [ ] Picking another language: loading screen, translated texts, footer labels in that language (URLs do not change).
- [ ] The whole page replays its animations as on first load (as with F5): in the hero, panels wipe in, the "100" zooms in, the headings slide in. No small "100" stays on screen during the zoom, and there is no pause with an empty hero.
- [ ] Switching language while scrolled down: the page stays where it was, the sections in view animate again, and the ones above or below animate when scrolled to.
- [ ] The timeline keeps its position (mobile strip and desktop carousel).
- [ ] The page URL does not change (no jump to `#`).
- [ ] Going back to the region language uses the regional variant (e.g. es-co).

## Everything else (same as before)
- [ ] Mobile: clicking a decade scrolls the timeline and moves the dot; swiping snaps to a card. (At 768 px and 1500 px the decades bar does not exist in Ceros.)
- [ ] Language dropdown scrolls internally.
- [ ] Hero and timeline take the full screen height.

## Console
- [ ] No errors. No `[Gallagher 100]` logs other than expected warnings. For details add `data-g100-debug="true"` to the container.
