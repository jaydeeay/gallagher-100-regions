# Architecture — 100 Years of Gallagher (regions)

## Pieces

```
Ceros Flex experience (working copy: /100-years-of-gallagher-miltiligual-copy)  ← design, English texts, animations
        │  manifest.v1.json (public once published)
        ▼
Host page (Sitecore or the test site)
  <div data-flex-inline …>                               ← the same snippet on every regional page
  <script src="flex-client.js">                          ← renders the experience (Ceros)
  <script type="module"> gallagher-100.js </script>      ← our logic (single SDK connection)
        │  fetch (simple GET, no preflight)
        ▼
GitHub Pages: data/regions.json + data/translations.json
```

In inline mode Ceros does **not** run the experience's Custom HTML, so all logic lives in the host script. The Ceros `customBodyHtml` is left untouched so the Ceros preview keeps working.

## What `src/gallagher-100.js` does

| Block | Before | Now |
|---|---|---|
| Full height for hero and timeline | Script 1 | `bindHeights()` (uses `first()`, not `only()`) |
| Timeline + decades (mobile only) | Script 2 | `bindTimeline(signal)` |
| Language dropdown scroll | Script 3 | `bindDropdown(signal)` |
| Translations | Script 4 | `setLanguage()` + bold phrases + `\n\n` as paragraphs |
| Region: initial language, CTA, footer, social | Script 5 | `resolveRegion()`, `applyFooter()`, `applySocial()`, `applyClosingCta()` |
| Cookie Policy link (CookieReports panel) | — | `cookiePolicyLink()` + `openCookiePolicy()` |
| Replay the page animations on language change | — | `resetPageAnimations()` + `playPageAnimations()` |

- One `connect(container)` call. If Ceros re-renders the page (`flex.page.change`) the script re-binds; previous listeners are cleaned up with `AbortController`.
- Logs are off (`DEBUG = false`); warnings (`console.warn`) are kept.
- Exposes `window.g100 = { version, region, language, setLanguage }` and dispatches the `g100:ready` event.

### Region
Order: `?g100-region=xx` (only with `data-g100-qa="true"`) → `data-gallagher-region` (optional) → longest matching path suffix (`/be-fr/100/`) → `defaultRegion` in `regions.json`. So the same snippet works on every regional page. If `regions.json` fails to load, a minimal US region built into the script is used.

### Language
- Each region has its own language (`es-co`, `fr-ch`, `en-gb`…).
- Content: exact language → `languageFallbacks` (`fr-ch` → `fr-be`) → base language (`es`) → Ceros English.
- English variants (`en-gb`) only list the texts that differ from the Ceros English (British spelling); the rest keeps the Ceros text. Without its own `bold`, an entry keeps the Ceros bold phrases still found in it. `languageFallbacks` can point another English region to a variant (e.g. `"en-au": "en-gb"`).
- The selector still shows the 11 Ceros buttons. If the region is `es-pe` and the visitor clicks "ES", the regional variant is used. The label drops the country when the variant does not match ("FR | Français").
- An empty `""` text hides the component (e.g. the third hero line in Chinese), except timeline 1927/1928, which keep the Ceros text.
- When the page loads in a language other than the Ceros English (`en-gb` included), the container is hidden (`visibility:hidden`) until translated (3 s max), then the page animations are replayed.

### Page animation replay
On a language change the whole page replays its animations, as on first load. Ceros starts a component's "on view" interactions (entrance animations, state transitions, delayed shows) when it comes into view, and starts them again when the component is hidden and shown again. The script reads those interactions from the Ceros markup (`script[type="application/cml-interactions+json"]` and `cml-interaction[on="view"]`), so no component ids are hard-coded.

While the loading screen covers the page, `resetPageAnimations()`:
- puts the targets of "on view" state transitions back in their initial state without a transition (e.g. the hero "100" zoom, the pillars);
- hides the targets of "on view" delayed shows (e.g. the looping "100" video, shown 5 s after the hero is in view);
- hides every visible component that has "on view" interactions.

When the loading screen goes away, `playPageAnimations()` shows those components again: what is in view animates at once, the rest when the visitor scrolls to it, and the delayed shows run again with their own delays. Hiding components shortens the page for a moment, so the scroll position is held (browser scroll anchoring is turned off on the Ceros scroller) until the layout is back.

Left alone: the loading screen, the language dropdown, the decades bar, the slides of the timelines (mobile strip and desktop carousel, so they keep their layout and position; the content inside each slide is replayed), triggers that swap content (`show-hide-others`), and state targets driven by several triggers (indicators such as the desktop decades bar).

### Footer
- Slots: locators `footer-link-N` / `footer-text-N` / `footer-divider-N`; a divider without a locator is the element right after its link in the row. Without `footer-link-N` locators, the original `cml-id`s are used (5 slots).
- The `a.cml-link` inside the text is written directly (URL and text). If the text has no link in Ceros, the script creates one with the same class. `setText` is **not** used because it removes the link. If the whole link group has an "Add link" instead, its navigation URL is updated.
- Unused slots are hidden, as are dividers left at the end of a wrapped line (`ResizeObserver`).
- A `MutationObserver` re-applies the footer if Ceros re-renders it.
- More links than slots: the Cookie Policy is kept, the last region links are left out and a `console.warn` lists them.
- The Ceros item after the slots (text with locator `cookie-policy`, today "Do Not Sell or Share My Personal Information - US Residents") is not written by the script; it only counts for the dividers, so the divider before it is shown. A region link with the same text is skipped, so it is not shown twice (US, Gallagher Re, Gallagher Specialty).

### Cookie Policy
- `cookiePolicy` in `regions.json` (`url` + `labels`) adds a link at the end of every region's footer. It takes the `footer-link-N` slot after the region links. A region can replace the URL or some labels (`"cookiePolicy": { "url": … }`) or have none (`"cookiePolicy": false`).
- On ajg.com the CookieReports script opens its cookie panel when a link matching `a[href*="policy.cookiereports.com/"], .CookieReportsLink` is clicked. It binds those links and a delegated handler on `document`, so it never sees links inside the Ceros shadow root: the click would just follow the `href`.
- The footer link keeps the real policy URL in `href` and the `CookieReportsLink` class. On click the script cancels the navigation and dispatches a click on a hidden `<a class="CookieReportsLink">` in the page with the same URL. CookieReports handles it (and stops it) as one of its own links. If the click reaches `window`, nobody handled it (no CookieReports on the page): the policy page opens in a new tab.
- A panel script URL (`…/<id>_panel-<lang>.js`) is turned into its policy page (`…/<id>-<lang>.html`), so the link never opens a JavaScript file.
- Other footer links to `policy.cookiereports.com` (e.g. "Do Not Sell or Share My Personal Information") are handled the same way.


### Component links (CTA)
If the component has an "Add link" in Ceros, the Lit property `currentNavigationHref` and the `href` are updated. Otherwise the script makes it clickable (`role=link`, `tabindex`, Enter/Space) and navigates itself.

### Ceros workarounds
- The EN/ES buttons link to a non-existent page (`href="#"`): the script cancels that navigation.
- Wrong `data-sdk-decade` values in the timeline: the script uses its own `DECADES` table.

## Data
- `data/regions.json` — generated from the regional sites spreadsheet with `tools/xlsx_to_regions.py`. Schema: `data/regions.schema.json`.
- `data/translations.json` — texts per language. Schema: `data/translations.schema.json`.
- `tools/validate.py` — run before publishing (see `docs/DATA_HOSTING.md`).

## Build
`tools/build.py` replaces `__G100_DATA_BASE__` and generates:
- `sitecore/100 Years Full HTML.txt` — the file for the web team, the same on every regional page;
- `site/` — one page per region at its path (`/co/100/`, `/100/` for the US) with that same snippet, an index and a copy of `data/`.
