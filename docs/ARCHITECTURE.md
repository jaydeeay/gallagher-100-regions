# Architecture — 100 Years of Gallagher (regions)

## Pieces

```
Ceros Flex experience (/100-years)          ← design, English texts, animations
        │  manifest.v1.json (public once published)
        ▼
Host page (Sitecore or the test site)
  <div data-flex-inline … data-gallagher-region="co">   ← the only thing that changes per region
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
| Region: initial language, CTA, footer, social | — | `resolveRegion()`, `applyFooter()`, `applySocial()`, `applyClosingCta()` |
| Replay the hero animation on language change | — | `resetHeroAnimation()` + `playHeroAnimation()` |

- One `connect(container)` call. If Ceros re-renders the page (`flex.page.change`) the script re-binds; previous listeners are cleaned up with `AbortController`.
- Logs are off (`DEBUG = false`); warnings (`console.warn`) are kept.
- Exposes `window.g100 = { version, region, language, setLanguage }` and dispatches the `g100:ready` event.

### Region
Order: `?g100-region=xx` (only with `data-g100-qa="true"`) → `data-gallagher-region` → longest matching path suffix (`/be-fr/100/`) → `defaultRegion` in `regions.json`. If `regions.json` fails to load, a minimal US region built into the script is used.

### Language
- Each region has its own language (`es-co`, `fr-ch`, `en-gb`…).
- Content: exact language → `languageFallbacks` (`fr-ch` → `fr-be`) → base language (`es`) → Ceros English.
- The selector still shows the 11 Ceros buttons. If the region is `es-pe` and the visitor clicks "ES", the regional variant is used. The label drops the country when the variant does not match ("FR | Français").
- An empty `""` text hides the component (e.g. the third hero line in Chinese), except timeline 1927/1928, which keep the Ceros text.
- When the page loads in a language other than English, the container is hidden (`visibility:hidden`) until translated (3 s max), then the hero animation is replayed.

### Hero animation replay
The hero intro is a sequence, not a single animation: the background panels wipe in, the "100" SVG zooms in (state "In place", 1 s with an 800 ms delay), the headings slide in, and 5 s later Ceros swaps the still "100" for a looping video (`100 Year Animation.webm`). Replaying only the zoom leaves an empty gap and a giant "100" sweeping behind the video and over text that is already in place.

So, while the loading screen covers the page, `resetHeroAnimation()`:
- hides the hero components whose entrance animation already ran (`[data-animation-phase]` other than `initial`, inside `hero-section`);
- hides the hero video;
- puts the "100" back in its initial state without a transition.

When the loading screen goes away, `playHeroAnimation()` shows those components again (Ceros re-runs an entrance animation when a component is shown) and activates the "100" state in the same frame. It shows the video again after `HERO_VIDEO_DELAY` (5 s), the delay Ceros uses.

### Footer
- Slots: locators `footer-link-N` / `footer-text-N` / `footer-divider-N`; a divider without a locator is the element right after its link in the row. Without `footer-link-N` locators, the original `cml-id`s are used (5 slots).
- The `a.cml-link` inside the text is written directly (URL and text). If the text has no link in Ceros, the script creates one with the same class. `setText` is **not** used because it removes the link. If the whole link group has an "Add link" instead, its navigation URL is updated.
- Unused slots are hidden, as are dividers left at the end of a wrapped line (`ResizeObserver`).
- A `MutationObserver` re-applies the footer if Ceros re-renders it.
- `{"type": "sitecore-handled"}` leaves the link to Sitecore (e.g. Cookie Policy in an iframe): `href="#"`, and clicking it dispatches `g100:sitecore-link` on `window` with `{ id, region, language }`.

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
- `sitecore/100 Years Full HTML.txt` — the file for the web team;
- `site/` — one page per region at its path (`/co/100/`, `/100/` for the US), an index and a copy of `data/`.
