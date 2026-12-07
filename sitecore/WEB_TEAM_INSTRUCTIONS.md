# 100 Years of Gallagher — web team instructions

## What changes compared to the previous file
- The **4 previous scripts** are replaced by **a single one** (same behavior: full height, timeline, language dropdown, translations).
- New: based on the region, the script sets the initial language, the "Get started with Gallagher" button link, the meta-footer links and the social links. The data is read from a public JSON file, so **changing a link does not require touching Sitecore**.
- New: the hero "100" animation replays when the language changes.

## What to paste
The full content of `100 Years Full HTML.txt` (embed + `flex-client.js` + `<script type="module">`), as before, in an HTML block on each region's `/…/100/` page.

## The only thing that changes per region
The `data-gallagher-region` attribute on the container:

```html
<div data-flex-inline style="height: 100vh"
     data-flex-manifest-url="…/manifest.v1.json"
     data-ceros-analytics="enabled"
     data-gallagher-region="co"></div>
```

| Site | Value | Site | Value |
|---|---|---|---|
| ajg.com (US) | `us` | ajg.com/uk | `uk` |
| /au | `au` | /ca · /ca-fr | `ca` · `ca-fr` |
| /co · /pe · /cl · /br | `co` · `pe` · `cl` · `br` | /be · /be-fr · /be-nl | `be` · `be-fr` · `be-nl` |
| /ch · /ch-de · /ch-fr | `ch` · `ch-de` · `ch-fr` | /se · /se-en · /se-fi | `se` · `se-en` · `se-fi` |
| /tr · /tr-en | `tr` · `tr-en` | /no · /mt · /gg · /je · /im | same as the segment |
| /ae · /in · /ph · /sg · /tw | same as the segment | /caribbean-islands | `caribbean-islands` |
| /gallagherre · /gallagher-specialty | same as the segment | | |

General rule: **the value is the site's URL segment**. If the attribute is missing, the script tries to infer it from the page path (`/be-fr/100/` → `be-fr`) and otherwise uses `us`.

## Optional settings (same container, no code changes)
- `data-g100-regions-url="…"` / `data-g100-translations-url="…"` — another location for the JSON files (e.g. a fixed version for production).
- `data-g100-debug="true"` — detailed console logs.
- `data-g100-qa="true"` — allows forcing the region with `?g100-region=xx` (test environments only).

## Cookie Policy
Not part of the JSON today. If Sitecore should handle it inside the Ceros footer, an entry `{"type": "sitecore-handled", "id": "cookie-policy", …}` in `regions.json` sets the link to `href="#"`, and clicking it dispatches:

```js
window.addEventListener('g100:sitecore-link', e => {
  // e.detail = { id: 'cookie-policy', region: 'co', language: 'es-co' }
  // open the Sitecore iframe / modal here
});
```

## Other events
- `g100:ready` on `window` when the page is ready; `window.g100` exposes `{ version, region, language, setLanguage(code) }`.

## Requirements
- Modern browsers (ES modules). No dependencies other than the Ceros SDK.
- The page must be able to `fetch` the JSON URL (GitHub Pages / jsDelivr, open CORS). With a CSP, add that domain to `connect-src` and `assets.ceros.site` to `script-src`.

## Test site
Each region has a page containing exactly this snippet: see the index on this repo's GitHub Pages URL.
