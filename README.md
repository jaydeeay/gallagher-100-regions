# gallagher-100-regions

Region-specific links, language and social links for the **100 Years of Gallagher** landing page (Ceros Flex embedded inline in Sitecore), plus a test site that mimics the regional Sitecore pages.

- **Test site:** this repo's GitHub Pages URL: one page per region at its own path (`/co/100/`, `/pe/100/`, `/100/`…) and an index of all regions.
- **Data:** `data/regions.json` (links, Cookie Policy, closing CTA, language and social links per region) and `data/translations.json` (texts).
- **For the web team:** `sitecore/100 Years Full HTML v<VERSION>.txt` (the same on every regional page; the version changes with every script change) + [sitecore/WEB_TEAM_INSTRUCTIONS.md](sitecore/WEB_TEAM_INSTRUCTIONS.md).

## Changing a link
Edit `data/regions.json` on GitHub and commit. The workflow validates the data and, if it passes, republishes the test site within a couple of minutes. Details: [docs/DATA_HOSTING.md](docs/DATA_HOSTING.md).

## Commands
```
python tools/xlsx_to_regions.py <regional-sites.xlsx> data/regions.json   # regenerate regions.json
python tools/validate.py                                                  # validate the data
python tools/build.py --data-base https://<user>.github.io/gallagher-100-regions/data   # snippet + site/
```

## Documentation
- [Architecture](docs/ARCHITECTURE.md)
- [Changes in Ceros](docs/CEROS_CHANGES.md)
- [Data hosting](docs/DATA_HOSTING.md)
- [QA checklist](docs/QA_CHECKLIST.md)
