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
- [ ] Opens the region's home page in a new tab (US → `https://www.ajg.com/home/`).
- [ ] Works with the keyboard (Tab + Enter).

## Gallagher logo (top)
- [ ] Opens the region's home page in a new tab, the same as the closing button (US → `https://www.ajg.com/home/`), on desktop and mobile.
- [ ] Works with the keyboard (Tab + Enter).

## Footer
- [ ] Number, text and URL of the links match `regions.json` (labels in the region language).
- [ ] No stray "|" dividers at the start or end of a line (check 375 px especially).
- [ ] The Cookie Policy is where the official site has it, in the region language, and its `href` is the region's policy page in that language (none in ph and se-fi).
- [ ] Peru shows its 10 links plus the Cookie Policy. No `console.warn` about footer slots.
- [ ] "Do Not Sell or Share My Personal Information - US Residents" appears only in US, Gallagher Re and Gallagher Specialty, once.
- [ ] Cookie Policy on ajg.com (Sitecore): opens the CookieReports panel, as the link in the site footer does, and the page does not navigate. Without CookieReports (test site): the policy page opens in a new tab.
- [ ] Social links: only the region's. No social links → "Find us on social media" is hidden.

## Language switch
- [ ] Footer links (Cookie Policy included) in the same order as the region's official site.
- [ ] Changing language keeps the Cookie Policy `href` on the region's page, and its label names that language (e.g. Colombia in English: "Cookie Policy (in Spanish)"; in Spanish, no note).
- [ ] Picking another language: loading screen, translated texts and decades, every footer link in that language, the "Do Not Sell…" link included (URLs do not change).
- [ ] Going back to English: the bold phrases are back (e.g. "A century" in the timeline heading).
- [ ] The flipbook (`storybook-embed`) shows the edition of the language shown (each language has its own).
- [ ] Australia (`/au/100/`) and the UK (`/uk/100/`) show their regional editions in English; other English sites (e.g. US, Caribbean) show the general English one.
- [ ] Going back to the region language shows the region's own footer texts again.
- [ ] The page animations are not replayed: the hero stays as it was, and the page stays where it was.
- [ ] The timeline keeps its position (mobile strip and desktop carousel).
- [ ] The page URL does not change (no jump to `#`).
- [ ] Going back to the region language uses the regional variant (e.g. es-co).

## Everything else (same as before)
- [ ] Mobile: clicking a decade scrolls the timeline and moves the dot; swiping snaps to a card. (At 768 px and 1500 px the decades bar does not exist in Ceros.)
- [ ] Language dropdown scrolls internally.
- [ ] The hero takes the full screen height (600 px minimum); the timeline keeps its Ceros height.
- [ ] Mobile: every slide of the timeline is reachable, and each decade label jumps to its first slide.

## Timeline links
- [ ] `/co/100/#timeline` shows the top of the page in Spanish, then scrolls down smoothly to the timeline heading (desktop and mobile).
- [ ] With reduced motion turned on in the device settings, it jumps to the timeline without animation.
- [ ] `/100/#timeline` (US) opens at the timeline in English.
- [ ] Clicking a `#timeline` link while on the page scrolls to the timeline.
- [ ] Scrolling or touching the page during the animation stops it, and the page is not pulled back to the timeline.
- [ ] On ajg.com, the short URLs (e.g. `ajg.com/co/LineaDeTiempo`) redirect to `/co/100/#timeline` and the site header does not cover the heading.

## Console
- [ ] No errors. No `[Gallagher 100]` logs other than expected warnings. For details add `data-g100-debug="true"` to the container.
