# Architecture — 100 Years of Gallagher (regions)

## Pieces

```
Ceros Flex experience (/100-years-of-gallagher)        ← design, English texts, animations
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
| Full height for the hero (600 px minimum) | Script 1 | `bindHeights()` (uses `first()`, not `only()`) |
| Timeline + decades (mobile only) | Script 2 | `bindTimeline(signal)` |
| Language dropdown scroll | Script 3 | `bindDropdown(signal)` |
| Translations (English included) and embed players | Script 4 | `setLanguage()` + `<strong>`/`<em>`/`<br>` + `\n\n` as paragraphs |
| Region: initial language, CTA, footer, social | Script 5 | `resolveRegion()`, `applyFooter()`, `applySocial()`, `applyClosingCta()`, `applyLogoLinks()` |
| Cookie Policy link (CookieReports panel) | — | `cookiePolicyLink()` + `openCookiePolicy()` |

- Elements are found only by their SDK locator, never by element id, so the script works on any copy of the experience that keeps the locators (see `docs/CEROS_CHANGES.md`).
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
- An empty `""` text hides the component (e.g. the third hero line in Chinese).
- When the page loads in a language other than the Ceros English (`en-gb` included), the container is hidden (`visibility:hidden`) until translated (3 s max). A language change shows the loading screen while the texts change; the animations are not replayed.

### Texts and formatting
- Every key of `translations.json` is the SDK locator of a Ceros element; the script translates every key the experience has (a key without a locator is ignored, and `tools/validate.py --manifest` lists them). `language-label` is written by the language selector.
- A text may use `<strong>`/`<b>`, `<em>`/`<i>` and `<br>` (other tags are ignored, entities such as `&amp;` are decoded), or be `{ "text": "…", "bold": ["…"] }`. Bold and italic phrases are wrapped in spans after the text is set, and removed before the next language.
- `en` is a dictionary too: going back to English sets the English text and its bold again, so no formatting is lost. An element whose Ceros text has the same words keeps its own line breaks (desktop and mobile versions may break lines differently).
- The original Ceros content of each element is captured once, on first load, and is used for a language without that text.

### Embeds
For an embed element (e.g. `storybook-embed`), the dictionary value is the player URL. Ceros runs an embed inside an isolation iframe whose `src` is a `data:` URL with the embed code; the script decodes it, replaces the `src` of the first `<iframe>` in that code and encodes it again. A language without a URL gets the Ceros embed back. Every language has its own storybook edition; Australia (`en-au` in `translations.json`) and the UK site (`overrides` of the `uk` region in `regions.json`) have their own regional editions. A `MutationObserver` puts the language's player back if Ceros renders the embed again.

### Opening the page at a section
A URL ending in `#timeline` (e.g. `/co/100/#timeline`, the target of the printed `ajg.com/…/Timeline` redirects) opens the page at the timeline. Once the page is ready (translated, loading screen gone), it waits `ANCHOR_DELAY` (0.6 s) and scrolls down in an animation of `ANCHOR_DURATION` (1.2 s, ease-in-out) to the first rendered element of `SECTION_ANCHORS.timeline` (`section-timeline`, then the desktop or mobile heading `timeline-heading` / `timeline-heading-1`, then `timeline-section`), placing it at the top below any fixed header of the host page. The destination is measured on every frame, so content above that changes size does not throw it off. Then, for 3 s, the section is kept in place while the page above it settles. Scrolling, touching or pressing a key stops all of this. With reduced motion (or a background tab) it jumps without animation. A `#timeline` link on the page itself uses the same animation, without the pause. Other sections can be added to `SECTION_ANCHORS`.

### Footer
- Slots: locators `footer-link-N` / `footer-text-N` / `footer-divider-N`.
- The `a.cml-link` inside the text is written directly (URL and text). If the text has no link in Ceros, the script creates one with the same class. `setText` is **not** used because it removes the link. If the whole link group has an "Add link" instead, its navigation URL is updated.
- Unused slots are hidden, as are dividers left at the end of a wrapped line (`ResizeObserver`).
- Links are shown in the order of the region's official footer: `footerOrder` in each region lists the link ids, plus `cookie-policy` for the Cookie Policy. Links it does not list go last. If a region has more links than slots, the last region links are left out (with a console warning), never the Cookie Policy.
- Link texts follow the language picked by the visitor: the region's own text when the language is the region's (e.g. `es-pe`), otherwise `footerLabels` in `regions.json` (translations shared by every region, keyed by the link's source text, i.e. its `en` label), otherwise English. A regional text that is just the English text (some official footers keep a link in English) gives way to the `footerLabels` translation, so every link is shown in the page's language. Some source texts are not English (Peruvian, Colombian and Chilean links): their `footerLabels` entry also has `en`.
- The Ceros link after the slots ("Do Not Sell…") keeps its URL and target; only its text is translated, with the same `footerLabels`.
- A `MutationObserver` re-applies the footer if Ceros re-renders it.
- More links than slots: the Cookie Policy is kept, the last region links are left out and a `console.warn` lists them.
- The Ceros item after the slots (text with locator `cookie-policy`, today "Do Not Sell or Share My Personal Information - US Residents") is shown only in the regions whose footer has a link with the same text (US, Gallagher Re, Gallagher Specialty), and hidden in the rest. Where it is shown, the region link with that text is skipped so it is not shown twice. If the element is removed in Ceros, the region link takes its place in the official order.

### Cookie Policy
- `cookiePolicy` in `regions.json` (`url`, `urls` + `labels`) adds a link to every region's footer. Its place is given by `footerOrder` (below); by default it goes last. Its `href` is the policy page in the region's language (`urls`, keyed by dictionary language), otherwise `url` (English), and does not change with the language selector. When the page is shown in another language, the label says which language the policy opens in, from `cookiePolicy.languageNotes[policy language][shown language]`: Colombia shows "Política de Cookies", and "Cookie Policy (in Spanish)" in English. A region with another policy has its own `url`/`urls` (it never takes the shared `urls`), and a region can have none (`"cookiePolicy": false`).
- On ajg.com the CookieReports script opens its cookie panel when a link matching `a[href*="policy.cookiereports.com/"], .CookieReportsLink` is clicked. It binds those links and a delegated handler on `document`, so it never sees links inside the Ceros shadow root: the click would just follow the `href`.
- The footer link keeps the real policy URL in `href` and the `CookieReportsLink` class. On click the script cancels the navigation and dispatches a click on a hidden `<a class="CookieReportsLink">` in the page with the same URL. CookieReports handles it (and stops it) as one of its own links. If the click reaches `window`, nobody handled it (no CookieReports on the page): the policy page opens in a new tab.
- A panel script URL (`…/<id>_panel-<lang>.js`) is turned into its policy page (`…/<id>-<lang>.html`), so the link never opens a JavaScript file.
- Other footer links to `policy.cookiereports.com` (e.g. "Do Not Sell or Share My Personal Information") are handled the same way.


### Component links (CTA and logo)
The closing button (`closing-cta`) and the Gallagher logo (`nav-logo`, and `footer-logo` if present) link to the region home, `closingUrl`, in a new tab. `"homeLink": { "newTab": false }` in `regions.json` opens it in the same tab instead (no HTML change needed).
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
- `sitecore/100 Years Full HTML v<VERSION>.txt` — the file for the web team, the same on every regional page. `<VERSION>` is the `VERSION` constant in `src/gallagher-100.js`: raise it whenever the script changes, so every file sent has its own name (older versions stay in the git history);
- `site/` — one page per region at its path (`/co/100/`, `/100/` for the US) with that same snippet, an index and a copy of `data/`.
