# 100 Years of Gallagher — web team instructions

## What changes compared to the previous file
- The **5 previous scripts** (full height, timeline, language dropdown, translations, regional configuration) are replaced by **a single one**, with the same behavior and one Ceros connection instead of five.
- Based on the region, the script sets the initial language, the "Get started with Gallagher" button link, the meta-footer links, the Cookie Policy link and the social links. The data is read from public JSON files, so **changing a link or a text does not require touching Sitecore**.
- Every text, English included, comes from `translations.json`, so switching back to English keeps its formatting.
- The Cookie Policy link in the Ceros footer opens the site's CookieReports panel (see below).
- UK English (`en-gb`) uses British spelling where the Ceros text differs.
- A link ending in `#timeline` opens the page and scrolls down to the timeline (see "Timeline links").

## What to paste
The full content of `100 Years Full HTML v<VERSION>.txt` (each delivery has its version in the name: always use the latest one received) (embed + `flex-client.js` + `<script type="module">`), as before, in an HTML block on each region's `/…/100/` page.

**The same file goes on every regional page, unchanged.** The script finds the region from the page path, as listed in `regions.json`:

| Page | Region | Page | Region |
|---|---|---|---|
| ajg.com/100/ (US) | `us` | /uk/100/ | `uk` |
| /au/100/ | `au` | /ca/100/ · /ca-fr/100/ | `ca` · `ca-fr` |
| /co/100/ · /pe/100/ · /cl/100/ · /br/100/ | `co` · `pe` · `cl` · `br` | /be/100/ · /be-fr/100/ · /be-nl/100/ | `be` · `be-fr` · `be-nl` |
| /ch/100/ · /ch-de/100/ · /ch-fr/100/ | `ch` · `ch-de` · `ch-fr` | /se/100/ · /se-en/100/ · /se-fi/100/ | `se` · `se-en` · `se-fi` |
| /tr/100/ · /tr-en/100/ | `tr` · `tr-en` | /no · /mt · /gg · /je · /im | same as the segment |
| /ae · /in · /ph · /sg · /tw | same as the segment | /caribbean-islands/100/ | `caribbean-islands` |
| /gallagherre/100/ · /gallagher-specialty/100/ | same as the segment | | |

If a page lives at another path, either update its `path` in `regions.json`, or force the region on the container:

```html
<div data-flex-inline style="height: 100vh"
     data-flex-manifest-url="…/manifest.v1.json"
     data-ceros-analytics="enabled"
     data-gallagher-region="co"></div>
```

A page that matches no region uses `us`.

## Optional settings (same container, no code changes)
- `data-gallagher-region="xx"` — force the region (see above).
- `data-g100-regions-url="…"` / `data-g100-translations-url="…"` — another location for the JSON files (e.g. a fixed version for production).
- `data-g100-debug="true"` — detailed console logs.
- `data-g100-qa="true"` — allows forcing the region with `?g100-region=xx` (test environments only).

## Timeline links (printed QR codes)
A link to the 100 Years page ending in `#timeline` opens the page and scrolls down to the timeline once it has loaded in the region's language (for example `https://www.ajg.com/co/100/#timeline`). No extra code is needed on the page.

Please configure these short URLs as **302 (temporary) redirects** to the region's 100 Years page with `#timeline`. They are printed in QR codes, so the short URL must not change; a 302 lets the target change later without browsers keeping the old one.

| Short URL (printed) | Redirect to |
|---|---|
| `ajg.com/timeline` | `https://www.ajg.com/100/#timeline` |
| `ajg.com/br/LinhaDoTempo` | `https://www.ajg.com/br/100/#timeline` |
| `ajg.com/co/LineaDeTiempo` | `https://www.ajg.com/co/100/#timeline` |
| `ajg.com/ca-fr/Chronologie` | `https://www.ajg.com/ca-fr/100/#timeline` |
| `ajg.com/be-fr/LigneDuTemps` | `https://www.ajg.com/be-fr/100/#timeline` |
| `ajg.com/ch-de/Zeitleiste` | `https://www.ajg.com/ch-de/100/#timeline` |
| `ajg.com/be-nl/Tijdlijn` | `https://www.ajg.com/be-nl/100/#timeline` |
| `ajg.com/se/Tidslinje` | `https://www.ajg.com/se/100/#timeline` |
| `ajg.com/se-fi/Aikajana` | `https://www.ajg.com/se-fi/100/#timeline` |
| `ajg.com/tr/Tarihce` | `https://www.ajg.com/tr/100/#timeline` |
| `ajg.com/tw/Timeline` | `https://www.ajg.com/tw/100/#timeline` |

Keep the region in the target path (`/co/100/`, not `/100/`): the page takes the region and its language from the path. To measure visits from the QR codes, campaign parameters can go before the `#`, e.g. `https://www.ajg.com/co/100/?utm_source=print&utm_medium=qr#timeline`.

## Cookie Policy
Every region gets a Cookie Policy link as the last item of the Ceros meta-footer (`cookiePolicy` in `regions.json`): its place follows the region's official footer and its `href` is the region's CookieReports policy page in the region's language. When the page is shown in another language, the label says so, e.g. "Cookie Policy (in Spanish)". Philippines and Sweden (Finnish) have none, as on their sites.

On ajg.com the CookieReports script opens its cookie panel when a link to `policy.cookiereports.com` is clicked. It only finds links in the page itself, and the Ceros footer is rendered inside a shadow root, so on its own the link would just open the policy page. The script handles it:
- the footer link keeps the real policy URL in its `href` and the `CookieReportsLink` class;
- a click on it is passed to a hidden copy of the link in the page, which CookieReports handles as its own and opens the same panel as the site footer;
- if CookieReports is not on the page, the policy page opens in a new tab.

No extra code is needed in Sitecore: only the CookieReports script the site already loads. Other footer links to `policy.cookiereports.com` (e.g. "Do Not Sell or Share My Personal Information") work the same way.

## Other events
- `g100:ready` on `window` when the page is ready; `window.g100` exposes `{ version, region, language, setLanguage(code) }`.

## Requirements
- Modern browsers (ES modules). No dependencies other than the Ceros SDK.
- The page must be able to `fetch` the JSON URL (GitHub Pages / jsDelivr, open CORS). With a CSP, add that domain to `connect-src` and `assets.ceros.site` to `script-src`.

## Test site
Each region has a page at its path containing exactly this snippet: see the index on this repo's GitHub Pages URL.
