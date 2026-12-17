# Data hosting

## How it works
The page does not store the links or the translations. Every time someone opens it, the script **downloads two files**:

- `regions.json` — per region: language, closing button and logo link, footer links (and the Cookie Policy) and social links.
- `translations.json` — the translated texts.

Both files live in this repo and **GitHub Pages publishes them** as regular web addresses:

```
https://<user>.github.io/gallagher-100-regions/data/regions.json
https://<user>.github.io/gallagher-100-regions/data/translations.json
```

## Changing a link
1. On GitHub, open `data/regions.json` → pencil icon.
2. Change the URL or the text. Example:
   ```json
   { "id": "terms-of-use", "url": "https://www.ajg.com/co/terminos/", "labels": { "es-co": "Términos de uso", "en": "Terms of Use" } }
   ```
3. "Commit changes". Within a couple of minutes GitHub republishes and the test site shows the change (reload with Ctrl+F5).

## Changing the Cookie Policy link
`cookiePolicy` at the top of `data/regions.json` is the Cookie Policy link of every region's footer. Its `href` is the policy page in the region's language (`urls`, keyed by dictionary language), otherwise `url` (English), whatever language the page is shown in. In another language the label says which language the policy opens in (`languageNotes[policy language][shown language]`, e.g. Colombia in English: "Cookie Policy (in Spanish)"):
```json
"cookiePolicy": {
  "url": "https://policy.cookiereports.com/d98d36c8-en-gb.html",
  "urls": { "es": "https://policy.cookiereports.com/d98d36c8-es.html", "fr-ca": "https://policy.cookiereports.com/d98d36c8-fr.html" },
  "labels": { "en": "Cookie Policy", "es": "Política de Cookies" },
  "languageNotes": { "es": { "en": "(in Spanish)", "pt": "(em espanhol)" } }
}
```
A region with another policy gets its own `"cookiePolicy": { "url": "…", "urls": { … } }`: it then uses only its own pages (today the US policy for us, gallagherre and gallagher-specialty, and the Canada/Australia/Malta/Norway policy, English and French). `"cookiePolicy": false` removes the link (ph and se-fi, as on their official sites). Regenerating from the spreadsheet keeps these settings.

## Footer link order
Each region's `footerOrder` copies the order of its official footer (the region's home page on ajg.com), with `cookie-policy` where the Cookie Policy link goes:
```json
"footerOrder": ["global-privacy-notice", "legal-information", "contact-us", "locations", "cookie-policy"]
```
The spreadsheet has no order, so regenerating from it keeps `footerOrder` and sorts the links by it; a new link goes last until it is added to `footerOrder` (the converter and `tools/validate.py` both report it).

## Footer link translations
`footerLabels` at the top of `data/regions.json` has the text of every footer link in each selector language, keyed by the link's source text (its `en` label):
```json
"Terms of Use": { "es": "Condiciones de uso", "pt": "Termos de uso", "fr-be": "Conditions d'utilisation", … }
```
When the visitor picks a language other than the region's, these texts are used; the region's own text in its language wins, unless it is just the English text. A new link without an entry is shown in English, and `tools/validate.py` warns about it. Regenerating from the spreadsheet keeps `footerLabels`.

## Page texts
`translations.json` has one block per language, English (`en`) included. Each key is the SDK locator of a Ceros element; a text may use `<strong>`, `<em>` and `<br>`:
```json
"timeline-heading": "<strong>A century</strong> built one relationship at a time."
```
For an embed (e.g. `storybook-embed`) the value is its player URL; a language without one shows the Ceros embed. A region-specific edition goes in `translations.json` when the region has its own language code (`en-au`), or in that region's `overrides` in `regions.json` when the code is shared (the UK edition: `regions.uk.overrides.en-gb`). A new text needs its locator in Ceros (see `docs/CEROS_CHANGES.md`).

## English variants
`translations.json` can have English variants such as `en-gb` with only the texts that differ from `en` (e.g. British spelling).

If the spreadsheet changes, regenerate everything with `python tools/xlsx_to_regions.py <regional-sites.xlsx> data/regions.json` and validate.

## Validate before publishing
```
python tools/validate.py
```
Checks: empty or `stageaz` URLs, languages without translations, missing labels, bold phrases that are not in the text, unsupported or unclosed tags, duplicate ids, keys without a locator in the experience (with `--manifest`), and no more links than footer slots (Cookie Policy included; 11 by default, or the count in the Ceros manifest with `--manifest`). On errors it exits with code 1. The GitHub workflow runs it on every change: if it fails, Pages is not updated.

## Why it works from another domain
GitHub Pages serves `.json` files with `Content-Type: application/json` and `Access-Control-Allow-Origin: *`, so any page (the test site or, later, ajg.com) can read them. The repo must be **public** for free GitHub Pages; the data only contains public links.

## For production (later)
With Pages, any change on `main` reaches the site within a minute, including an accidental one. For production, point to a **fixed version** instead:

```
https://cdn.jsdelivr.net/gh/<user>/gallagher-100-regions@v1.0.0/data/regions.json
```

Create a tag (`v1.0.0`) once the data is approved; to publish changes, create a new tag and update the URL (or use `@v1` so jsDelivr picks the latest `v1.x.x`, with a few hours of cache). The URL is set on the container without touching the code: `data-g100-regions-url="…"`.

## If the JSON fails to load
- `regions.json` fails → a minimal US region built into the script is used (English page, CTA to ajg.com/home).
- `translations.json` fails → the page stays in English.
In both cases a `console.warn` explains why.
