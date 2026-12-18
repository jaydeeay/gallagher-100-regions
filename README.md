# gallagher-100-regions

Region-specific links, language and texts for the **100 Years of Gallagher** landing page (Ceros Flex embedded inline in Sitecore).

- `sitecore/`: the HTML for every regional `/…/100/` page, in two versions that only differ in where the page reads its data:
  - `100 Years Full HTML v<VERSION>.txt`: the copies in the ajg.com media library (`/-/media/files/gallagher/global/100-year-data/`), which must hold the current `regions.json` and `translations.json`.
  - `100 Years Full HTML v<VERSION> - GitHub data.txt`: this repo's GitHub Pages, to test changes to the data straight from the repo.
- `data/regions.json` and `data/translations.json`: links and texts per region and language.
- `src/gallagher-100.js` and `tools/build.py`: the page script and the build of the HTML and the test site.
- Test site: this repo's GitHub Pages URL, one page per region at its own path (`/co/100/`, `/100/`…).

```
python tools/build.py --data-base https://<user>.github.io/gallagher-100-regions/data
```
