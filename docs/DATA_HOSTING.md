# Data hosting

## How it works
The page does not store the links or the translations. Every time someone opens it, the script **downloads two files**:

- `regions.json` — per region: language, closing button link, footer links (and the Cookie Policy) and social links.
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
`cookiePolicy` at the top of `data/regions.json` is the link added at the end of every region's footer:
```json
"cookiePolicy": { "url": "https://policy.cookiereports.com/<id>-<lang>.html", "labels": { "en": "Cookie Policy", "es": "Política de Cookies" } }
```
For one region only, add to that region `"cookiePolicy": { "url": "…" }` (its own URL; `labels` optional), or `"cookiePolicy": false` for no link. Regenerating from the spreadsheet keeps these settings.

## English variants
`translations.json` can have English variants such as `en-gb` with only the texts that differ from the Ceros English (e.g. British spelling). The other texts stay as in Ceros.

If the spreadsheet changes, regenerate everything with `python tools/xlsx_to_regions.py <regional-sites.xlsx> data/regions.json` and validate.

## Validate before publishing
```
python tools/validate.py
```
Checks: empty or `stageaz` URLs, languages without translations, missing labels, bold phrases that are not in the text, duplicate ids, and no more links than footer slots (Cookie Policy included; 11 by default, or the count in the Ceros manifest with `--manifest`). On errors it exits with code 1. The GitHub workflow runs it on every change: if it fails, Pages is not updated.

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
