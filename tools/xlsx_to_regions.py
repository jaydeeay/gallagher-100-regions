"""
Generates data/regions.json from the regional sites spreadsheet.

Usage:
    python tools/xlsx_to_regions.py <regional-sites.xlsx> data/regions.json

Sheet read: "Footer Links"
  - Row 2 = headers. Col A = Site Name, B = Site URL(s), C = Page checked (site home page).
  - Cols D..AR = meta-footer links (cell = URL or "x"). The text shown on the site is the
    tooltip of the cell hyperlink; the column header is used as the English label.
  - Cols AS..AW = social links (Facebook, Instagram, LinkedIn, X (Twitter), YouTube).
The spreadsheet has no Cookie Policy column, no translations of the link texts and no link
order: the "cookiePolicy" settings (top level and per region), "footerLabels", "homeLink", each region's
"overrides" and "footerOrder" (the order of the region's official footer) of the current regions.json are kept
when it is regenerated, and the footer links are sorted by "footerOrder" (new links go last).

Requires openpyxl (pip install openpyxl).
"""
import json
import os
import re
import sys
import unicodedata

import openpyxl

SHEET = "Footer Links"
HEADER_ROW = 2
FIRST_DATA_ROW = 3
COL_SITE, COL_URL, COL_HOME = 1, 2, 3  # 1-based
SOCIAL_HEADERS = {"facebook": "facebook", "instagram": "instagram", "linkedin": "linkedin",
                  "x (twitter)": "x", "youtube": "youtube"}

# Language of each site, from the "100 Yr landing page" sheet (Language column).
LANG_BASE = {
    "english": "en", "english (gb)": "en", "french": "fr", "dutch": "nl", "portugesse": "pt",
    "portuguese": "pt", "spanish": "es", "swedish": "sv", "finnish": "fi", "german": "de",
    "traditional chinese": "zh", "turkish": "tr",
}
# Site ids that are not a country: "virtual" country for the language code.
NON_COUNTRY = {"us": "us", "caribbean-islands": "gb", "gallagherre": "gb", "gallagher-specialty": "gb"}
COUNTRY_FIX = {"uk": "gb"}
# Sites that are not included (see the spreadsheet notes).
SKIP_IDS = {"moi"}

# "General" language when there is no specific translation and the base rule (es-pe -> es) is not enough.
LANGUAGE_FALLBACKS = {"fr-ch": "fr-be"}


def slug(text):
    t = unicodedata.normalize("NFKD", str(text)).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-")


def site_id(url):
    u = str(url).strip().lower()
    if not u.startswith("ajg.com"):
        return None
    path = u[len("ajg.com"):].strip("/").split("/")[0].rstrip("*")
    return path or "us"


def is_url(v):
    return isinstance(v, str) and v.strip().lower().startswith("http")


def language_for(sid, language_label):
    base = LANG_BASE.get(str(language_label or "").strip().lower())
    if not base:
        raise SystemExit(f"Unknown language for '{sid}': {language_label!r}")
    country = NON_COUNTRY.get(sid) or COUNTRY_FIX.get(sid.split("-")[0], sid.split("-")[0])
    return f"{base}-{country}"


def main(xlsx_path, out_path):
    wb = openpyxl.load_workbook(xlsx_path)  # no data_only, so hyperlinks can be read
    ws = wb[SHEET]
    headers = [c.value for c in ws[HEADER_ROW]]

    langs = {}
    lp = wb["100 Yr landing page"]
    for row in lp.iter_rows(min_row=2, values_only=True):
        if row[1]:
            langs[site_id(row[1])] = row[2]

    social_cols = {i: SOCIAL_HEADERS[h.strip().lower()] for i, h in enumerate(headers)
                   if h and h.strip().lower() in SOCIAL_HEADERS}
    link_cols = [i for i in range(COL_HOME, len(headers)) if headers[i] and i not in social_cols]

    regions, report = {}, []
    for row in ws.iter_rows(min_row=FIRST_DATA_ROW):
        name, url = row[COL_SITE - 1].value, row[COL_URL - 1].value
        sid = site_id(url) if url else None
        if not sid:
            if name and url:
                report.append(f"skipped (other domain): {name} — {url}")
            continue
        if sid in SKIP_IDS:
            report.append(f"skipped (no footer links): {name}")
            continue
        lang = language_for(sid, langs.get(sid))
        home = row[COL_HOME - 1].value
        footer = []
        for i in link_cols:
            cell = row[i]
            if not is_url(cell.value):
                continue
            header = str(headers[i]).strip()
            tooltip = (cell.hyperlink.tooltip if cell.hyperlink else None) or header
            if lang.startswith("en-"):
                labels = {"en": tooltip.strip()}  # English site: its real text is the English label
            else:
                labels = {lang: tooltip.strip(), "en": header}
            footer.append({"id": slug(header), "url": cell.value.strip(), "labels": labels})
        social = {key: row[i].value.strip() for i, key in social_cols.items() if is_url(row[i].value)}
        path = "/100/" if sid == "us" else f"/{sid}/100/"
        regions[sid] = {
            "name": str(name).strip(),
            "path": path,
            "defaultLanguage": lang,
            "closingUrl": str(home).strip() if is_url(home) else f"https://www.ajg.com/{sid}/",
            "footer": footer,
            "social": social,
        }

    # Settings that are not in the spreadsheet (Cookie Policy) are kept from the current file.
    previous = {}
    if os.path.exists(out_path):
        with open(out_path, encoding="utf-8") as fh:
            previous = json.load(fh)
    for sid, r in regions.items():
        old = previous.get("regions", {}).get(sid) or {}
        if old.get("cookiePolicy") is not None:
            r["cookiePolicy"] = old["cookiePolicy"]
        order = old.get("footerOrder")
        if order:
            rank = {link_id: n for n, link_id in enumerate(order)}
            r["footer"].sort(key=lambda link: rank.get(link["id"], len(order)))  # stable: new links last
            regions[sid] = {k: v for k, v in r.items() if k not in ("footer", "social", "cookiePolicy")}
            regions[sid].update({"footerOrder": order, "footer": r["footer"], "social": r["social"]})
            if "cookiePolicy" in r:
                regions[sid]["cookiePolicy"] = r["cookiePolicy"]
            new_ids = [link["id"] for link in r["footer"] if link["id"] not in rank]
            if new_ids:
                report.append(f"{sid}: not in footerOrder (shown last): {', '.join(new_ids)}")
        if old.get("overrides"):
            regions[sid]["overrides"] = old["overrides"]

    data = {
        "$schema": "./regions.schema.json",
        "version": 1,
        "source": "AJG regional sites spreadsheet (Footer Links sheet)",
        "defaultRegion": "us",
        "languageFallbacks": LANGUAGE_FALLBACKS,
        **({"cookiePolicy": previous["cookiePolicy"]} if previous.get("cookiePolicy") else {}),
        **({"footerLabels": previous["footerLabels"]} if previous.get("footerLabels") else {}),
        **({"homeLink": previous["homeLink"]} if previous.get("homeLink") else {}),
        "regions": regions,
    }
    with open(out_path, "w", encoding="utf-8", newline="\n") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=2)
        fh.write("\n")

    sys.stdout.reconfigure(encoding="utf-8")
    print(f"{len(regions)} regions -> {out_path}")
    for sid, r in regions.items():
        print(f"  {sid:20} {r['defaultLanguage']:6} links={len(r['footer']):2} social={len(r['social'])}")
    for line in report:
        print("  " + line)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    main(sys.argv[1], sys.argv[2])
