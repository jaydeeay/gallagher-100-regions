"""
Builds, from src/gallagher-100.js and data/:
  1. sitecore/100 Years Full HTML v<VERSION>[ - GitHub data].txt
                                       -> what is sent to the web team (embed + script, ready to paste,
                                          the same on every regional page), in two versions that only
                                          differ in where the page reads regions.json and translations.json:
                                            - 100 Years Full HTML v<VERSION>.txt: the files in the ajg.com
                                              media library (PRODUCTION_DATA_BASE).
                                            - 100 Years Full HTML v<VERSION> - GitHub data.txt: this repo's
                                              GitHub Pages (--data-base), to test changes to the data
                                              straight from the repo.
                                          <VERSION> is the VERSION constant of the script: raise it whenever
                                          the script changes, so each file sent to the web team has its own
                                          name. Only the current version is kept in sitecore/ (older ones
                                          are in git).
  2. <out>/                            -> test site that mimics Sitecore: one page per region at its
                                          path (/co/100/, /pe/100/, /100/ for the US) + index + data/.
                                          Every page has the same snippet; the script finds the region
                                          from the path.

Usage:
    python tools/build.py --data-base https://USER.github.io/REPO/data [--out site]
                          [--manifest URL] [--analytics enabled|disabled] [--no-snippet]

--data-base : where regions.json and translations.json are hosted (absolute URL for Sitecore).
--manifest  : manifest.v1.json of the published Ceros experience to use.
"""
import argparse
import glob
import html
import json
import os
import re
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_MANIFEST = "https://arthur-j-gallagher.ceros.site/100-years-of-gallagher/manifest.v1.json"
# regions.json and translations.json as published in the ajg.com media library.
PRODUCTION_DATA_BASE = "https://www.ajg.com/-/media/files/gallagher/global/100-year-data"


def snippet(script, manifest, analytics, data_base):
    code = script.replace("__G100_DATA_BASE__", data_base.rstrip("/"))
    return f"""<!-- ========================================================= -->
<!-- GALLAGHER 100-YEAR ANNIVERSARY                            -->
<!-- SITECORE FLEX INLINE IMPLEMENTATION                       -->
<!-- ONE EMBED + ONE SCRIPT, THE SAME ON EVERY REGIONAL PAGE   -->
<!-- ========================================================= -->

<!-- CEROS FLEX INLINE EMBED -->

<div data-flex-inline style="height: 100vh" data-flex-manifest-url="{manifest}" data-ceros-analytics="{analytics}"></div>
<script src="https://assets.ceros.site/js/flex-client.js"></script>


<!-- ========================================================= -->
<!-- GALLAGHER 100 YEARS: HOST SCRIPT                          -->
<!-- Region from the page path (/co/100/, /pe/100/, /100/...)  -->
<!-- Data: regions.json + translations.json                    -->
<!-- ========================================================= -->

<script type="module">
{code.strip()}
</script>

<!-- ========================================================= -->
<!-- END: GALLAGHER 100-YEAR SITECORE IMPLEMENTATION           -->
<!-- ========================================================= -->
"""


PAGE = """<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<style>
  body {{ margin: 0; font-family: Arial, sans-serif; }}
  .g100-test-bar {{ position: fixed; z-index: 2147483647; right: 8px; bottom: 8px; background: #1b2a49; color: #fff;
    font: 12px/1.4 Arial, sans-serif; padding: 6px 10px; border-radius: 4px; opacity: .85; }}
  .g100-test-bar a {{ color: #ffd200; }}
</style>
</head>
<body>
<!-- ===== Start of Sitecore snippet ===== -->
{snippet}
<!-- ===== End of Sitecore snippet ===== -->
<div class="g100-test-bar">TEST · region <b>{region_id}</b> · <a href="{index}">all regions</a></div>
</body>
</html>
"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data-base", required=True)
    ap.add_argument("--out", default=os.path.join(ROOT, "site"))
    ap.add_argument("--manifest", default=DEFAULT_MANIFEST)
    ap.add_argument("--analytics", default="enabled", choices=["enabled", "disabled"])
    ap.add_argument("--no-snippet", action="store_true", help="do not regenerate the sitecore/100 Years Full HTML files")
    a = ap.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")

    script = open(os.path.join(ROOT, "src", "gallagher-100.js"), encoding="utf-8").read()
    regions = json.load(open(os.path.join(ROOT, "data", "regions.json"), encoding="utf-8"))

    if not a.no_snippet:
        os.makedirs(os.path.join(ROOT, "sitecore"), exist_ok=True)
        version = re.search(r"const VERSION = '([^']+)';", script).group(1)
        outputs = {
            f"100 Years Full HTML v{version}.txt": PRODUCTION_DATA_BASE,
            f"100 Years Full HTML v{version} - GitHub data.txt": a.data_base,
        }
        for old in glob.glob(os.path.join(ROOT, "sitecore", "100 Years Full HTML*.txt")):
            if os.path.basename(old) not in outputs:
                os.remove(old)
                print("removed", os.path.basename(old))
        for name, data_base in outputs.items():
            path = os.path.join(ROOT, "sitecore", name)
            content = snippet(script, a.manifest, "enabled", data_base)
            previous = open(path, encoding="utf-8").read() if os.path.exists(path) else None
            if previous is not None and previous != content:
                print(f"WARNING: {name} already exists with other content. If the script changed, raise VERSION in "
                      "src/gallagher-100.js so the web team gets a file with a new name.")
            with open(path, "w", encoding="utf-8", newline="\n") as fh:
                fh.write(content)
            print("snippet ->", path, "(changed)" if previous != content else "(unchanged)")

    out = os.path.abspath(a.out)
    if os.path.isdir(out):
        shutil.rmtree(out)
    os.makedirs(os.path.join(out, "data"))
    for name in ("regions.json", "translations.json"):
        shutil.copy(os.path.join(ROOT, "data", name), os.path.join(out, "data", name))
    open(os.path.join(out, ".nojekyll"), "w").close()

    rows = []
    for rid, r in sorted(regions["regions"].items(), key=lambda kv: kv[1].get("name", kv[0])):
        rel = r["path"].strip("/")  # "co/100" or "100"
        page_dir = os.path.join(out, *rel.split("/"))
        os.makedirs(page_dir, exist_ok=True)
        depth = len(rel.split("/"))
        index_link = "../" * depth
        with open(os.path.join(page_dir, "index.html"), "w", encoding="utf-8", newline="\n") as fh:
            fh.write(PAGE.format(
                lang=r["defaultLanguage"], title=f"100 Years — {html.escape(r.get('name', rid))} (test)",
                snippet=snippet(script, a.manifest, a.analytics, a.data_base),
                region_id=rid, index=index_link))
        rows.append(f'<tr><td>{html.escape(r.get("name", rid))}</td><td><code>{rid}</code></td>'
                    f'<td>{r["defaultLanguage"]}</td><td>{len(r.get("footer", [])) + (0 if r.get("cookiePolicy") is False or not (regions.get("cookiePolicy") or r.get("cookiePolicy")) else 1)}</td>'
                    f'<td>{len(r.get("social", {}))}</td><td><a href="{rel}/">{r["path"]}</a></td></tr>')

    with open(os.path.join(out, "index.html"), "w", encoding="utf-8", newline="\n") as fh:
        fh.write(f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>100 Years of Gallagher — test pages by region</title>
<style>body{{font-family:Arial,sans-serif;max-width:960px;margin:32px auto;padding:0 16px;color:#1b2a49}}
table{{border-collapse:collapse;width:100%}}td,th{{border-bottom:1px solid #ddd;padding:6px 8px;text-align:left}}
code{{background:#f3f3f3;padding:1px 4px}}</style></head><body>
<h1>100 Years of Gallagher — test pages by region</h1>
<p>Each page mimics a regional Sitecore page: it contains exactly the snippet delivered to the web team
(Ceros inline embed + script), the same on every page. The script finds the region from the page path.</p>
<p>Ceros experience: <code>{html.escape(a.manifest)}</code><br>Data: <code>{html.escape(a.data_base)}</code></p>
<table><thead><tr><th>Site</th><th>Region</th><th>Language</th><th>Footer links (incl. Cookie Policy)</th><th>Social</th><th>Page</th></tr></thead>
<tbody>{''.join(rows)}</tbody></table></body></html>
""")
    print(f"test site -> {out} ({len(rows)} regions)")


if __name__ == "__main__":
    main()
