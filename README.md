# gallagher-100-regions

Region-specific links, language and texts for the **100 Years of Gallagher** landing page (Ceros Flex embedded inline in Sitecore).

- `sitecore/100 Years Full HTML v<VERSION>.txt`: the HTML for every regional `/…/100/` page.
- `data/regions.json` and `data/translations.json`: links and texts per region and language, loaded by the page from this repo's GitHub Pages.
- `src/gallagher-100.js` and `tools/build.py`: the page script and the build of the HTML and the test site.
- Test site: this repo's GitHub Pages URL, one page per region at its own path (`/co/100/`, `/100/`…).

```
python tools/build.py --data-base https://<user>.github.io/gallagher-100-regions/data
```
