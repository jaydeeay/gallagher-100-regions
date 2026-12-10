"""
Validates the 100 Years landing page data before publishing it.

Usage:
    python tools/validate.py [--regions data/regions.json] [--translations data/translations.json]
                             [--max-links 11] [--manifest path/or/url/manifest.v1.json]

Exits with code 1 on errors (suitable for a GitHub Action). Standard library only;
if `jsonschema` is installed it is used for schema validation, otherwise a built-in minimal validator is used.

Checks:
  - Schema (data/regions.schema.json and data/translations.schema.json).
  - defaultRegion exists; link ids are unique within a region.
  - Every region has a language that can be displayed (specific, general or English translation).
  - Non-empty https URLs and no staging URLs (stageaz.).
  - Every link has a label in the region language (or 'en' for English regions), and
    footerLabels has its text in every selector language (warning otherwise).
  - Bold phrases exist in their text; texts only use <strong>/<b>, <em>/<i> and <br>, balanced.
  - Every language has the texts English has (warning), and English has every key.
  - With --manifest: dictionary keys without an SDK locator in the experience (warning), and
    embed keys (e.g. storybook-embed) whose value is not an https URL.
  - footerOrder only lists the region's link ids (and 'cookie-policy'); unlisted links are warned about.
  - No region has more links than footer slots, counting the Cookie Policy link
    (--max-links or the --manifest locators).
"""
import argparse
import json
import os
import re
import sys
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SELECTOR_LANGS = {"en", "fr-ca", "fr-be", "nl", "es", "tr", "de", "sv", "pt", "zh", "fi"}

# ---------------------------------------------------------------- minimal 2020-12 validator
def _tname(x):
    if isinstance(x, bool): return "boolean"
    if isinstance(x, int): return "integer"
    if isinstance(x, float): return "number"
    if isinstance(x, str): return "string"
    if isinstance(x, list): return "array"
    if isinstance(x, dict): return "object"
    return "null"


def _v(inst, s, root, p="$"):
    errs = []
    if s is True or s == {}:
        return errs
    if "$ref" in s:
        node = root
        for part in s["$ref"].lstrip("#/").split("/"):
            node = node[part]
        errs += _v(inst, node, root, p)
    if "type" in s:
        t = _tname(inst)
        if not (t == s["type"] or (s["type"] == "number" and t == "integer")):
            return errs + [f"{p}: is {t}, expected {s['type']}"]
    if "enum" in s and inst not in s["enum"]:
        errs.append(f"{p}: {inst!r} is not an allowed value")
    if "const" in s and inst != s["const"]:
        errs.append(f"{p}: {inst!r} should be {s['const']!r}")
    if isinstance(inst, str):
        if "minLength" in s and len(inst) < s["minLength"]:
            errs.append(f"{p}: empty or too short")
        if "maxLength" in s and len(inst) > s["maxLength"]:
            errs.append(f"{p}: should be empty ({inst[:50]!r})")
        if "pattern" in s and not re.search(s["pattern"], inst):
            errs.append(f"{p}: invalid format ({inst[:60]!r})")
    if isinstance(inst, int) and not isinstance(inst, bool) and "minimum" in s and inst < s["minimum"]:
        errs.append(f"{p}: less than {s['minimum']}")
    if isinstance(inst, list):
        if "minItems" in s and len(inst) < s["minItems"]:
            errs.append(f"{p}: needs at least {s['minItems']} item(s)")
        if s.get("uniqueItems") and len({json.dumps(x, sort_keys=True) for x in inst}) != len(inst):
            errs.append(f"{p}: duplicate items")
        if "items" in s:
            for i, x in enumerate(inst):
                errs += _v(x, s["items"], root, f"{p}[{i}]")
    if isinstance(inst, dict):
        for r in s.get("required", []):
            if r not in inst:
                errs.append(f"{p}: missing '{r}'")
        if "minProperties" in s and len(inst) < s["minProperties"]:
            errs.append(f"{p}: is empty")
        if "propertyNames" in s:
            for k in inst:
                errs += _v(k, s["propertyNames"], root, f"{p}<key {k!r}>")
        props, pats = s.get("properties", {}), s.get("patternProperties", {})
        for k, x in inst.items():
            matched = False
            if k in props:
                matched = True
                errs += _v(x, props[k], root, f"{p}.{k}")
            for pat, ss in pats.items():
                if re.search(pat, k):
                    matched = True
                    if k not in props:
                        errs += _v(x, ss, root, f"{p}.{k}")
            if not matched and "additionalProperties" in s:
                ap = s["additionalProperties"]
                if ap is False:
                    errs.append(f"{p}: property not allowed '{k}'")
                else:
                    errs += _v(x, ap, root, f"{p}.{k}")
    for sub in s.get("allOf", []):
        errs += _v(inst, sub, root, p)
    if "anyOf" in s and all(_v(inst, sub, root, p) for sub in s["anyOf"]):
        errs.append(f"{p}: matches none of the options")
    if "oneOf" in s:
        res = [_v(inst, sub, root, p) for sub in s["oneOf"]]
        if sum(1 for r in res if not r) != 1:
            errs.append(f"{p}: invalid value (" + " | ".join("; ".join(r) for r in res if r)[:300] + ")")
    if "not" in s and not _v(inst, s["not"], root, p):
        errs.append(f"{p}: value not allowed")
    if "if" in s:
        if not _v(inst, s["if"], root, p):
            if "then" in s:
                errs += _v(inst, s["then"], root, p)
        elif "else" in s:
            errs += _v(inst, s["else"], root, p)
    return errs


def schema_errors(data, schema):
    try:
        import jsonschema  # noqa: F401
        validator = jsonschema.Draft202012Validator(schema)
        return [f"$.{'.'.join(map(str, e.path))}: {e.message}" for e in validator.iter_errors(data)]
    except ImportError:
        return _v(data, schema, schema)


# ---------------------------------------------------------------- helpers
def load_json(path_or_url):
    if re.match(r"^https?://", path_or_url):
        req = urllib.request.Request(path_or_url, headers={"User-Agent": "Mozilla/5.0 (validate.py)"})
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.loads(r.read().decode("utf-8"))
    with open(path_or_url, encoding="utf-8") as fh:
        return json.load(fh)


def norm(s):
    return re.sub(r"\s+", " ", s).strip()


def resolve_language(lang, translations, fallbacks, seen=None):
    """Same as src/gallagher-100.js: specific -> languageFallbacks -> base -> en."""
    seen = seen or set()
    if lang in seen:
        return "en"
    seen.add(lang)
    if lang == "en" or lang.startswith("en-"):
        return "en"
    if lang in translations:
        return lang
    if lang in fallbacks:
        return resolve_language(fallbacks[lang], translations, fallbacks, seen)
    base = lang.split("-")[0]
    if base in translations:
        return base
    return "en"


def manifest_slots(manifest):
    text = json.dumps(manifest)
    def count(prefix):
        n = 0
        while re.search(r'cml-locator=\\?"[^"\\]*\b' + re.escape(f"{prefix}{n + 1}") + r'\b', text):
            n += 1
        return n
    return count("footer-link-"), count("footer-divider-")


def manifest_locators(manifest):
    """SDK locators in the experience, and those on embed elements."""
    text = json.dumps(manifest).replace('\\"', '"')
    locators, embeds = set(), set()
    for tag, value in re.findall(r'<(cml-[a-z-]+)\b[^>]*?cml-locator="([^"]*)"', text):
        for loc in value.split():
            locators.add(loc)
            if tag == "cml-embed":
                embeds.add(loc)
    return locators, embeds


# ---------------------------------------------------------------- rules
def check(regions, translations, max_links, manifest=None):
    errors, warnings = [], []
    sch_r = load_json(os.path.join(ROOT, "data", "regions.schema.json"))
    sch_t = load_json(os.path.join(ROOT, "data", "translations.schema.json"))
    errors += [f"[regions schema] {e}" for e in schema_errors(regions, sch_r)]
    errors += [f"[translations schema] {e}" for e in schema_errors(translations, sch_t)]

    T = {k: v for k, v in translations.items() if isinstance(v, dict)}
    fallbacks = regions.get("languageFallbacks", {}) or {}
    R = regions.get("regions", {}) or {}

    if regions.get("defaultRegion") not in R:
        errors.append(f"defaultRegion '{regions.get('defaultRegion')}' does not exist in regions")

    for src, dst in fallbacks.items():
        if resolve_language(dst, T, fallbacks) == "en" and not dst.startswith("en"):
            errors.append(f"languageFallbacks: '{src}' -> '{dst}', but '{dst}' has no translations")

    if manifest is not None:
        links, dividers = manifest_slots(manifest)
        if links == 0:
            errors.append("The manifest has no footer-link-N locators: the footer links cannot be set.")
        if dividers < links - 1:
            warnings.append(f"The manifest has {links} footer-link but only {dividers} footer-divider (expected {links - 1}).")
        max_links = links

    shared = regions.get("footerLabels") or {}
    untranslated = {}
    cookie = regions.get("cookiePolicy")
    if cookie and "stageaz." in (cookie.get("url") or "").lower():
        errors.append(f"cookiePolicy.url: staging URL ({cookie.get('url')})")

    def check_cookie_urls(where, policy):
        for lang, page in ((policy or {}).get("urls") or {}).items():
            if lang not in SELECTOR_LANGS:
                errors.append(f"{where}.urls: '{lang}' is not a selector language (never used)")
            if "stageaz." in page.lower():
                errors.append(f"{where}.urls.{lang}: staging URL ({page})")
    check_cookie_urls("cookiePolicy", cookie)

    for rid, r in R.items():
        lang = r.get("defaultLanguage", "")
        shown = resolve_language(lang, T, fallbacks)
        if shown == "en" and not lang.startswith("en"):
            warnings.append(f"[{rid}] '{lang}' has no specific or general translation: it will be shown in English")
        if shown not in SELECTOR_LANGS:
            errors.append(f"[{rid}] displayed language '{shown}' is not in the language selector")

        urls = [("closingUrl", r.get("closingUrl", ""))] + [(f"social.{k}", u) for k, u in (r.get("social") or {}).items()]
        footer = r.get("footer") or []
        own_cookie = r.get("cookiePolicy")
        has_cookie = bool(cookie or own_cookie) and own_cookie is not False
        if isinstance(own_cookie, dict):
            check_cookie_urls(f"[{rid}] cookiePolicy", own_cookie)
            if own_cookie.get("url"):
                urls.append(("cookiePolicy.url", own_cookie["url"]))
            if not cookie and not own_cookie.get("url"):
                errors.append(f"[{rid}] cookiePolicy: no URL (and no top-level cookiePolicy)")
        if has_cookie and not lang.startswith("en"):
            labels = {**((cookie or {}).get("labels") or {}), **(own_cookie.get("labels") or {} if isinstance(own_cookie, dict) else {})}
            if not {lang, shown, lang.split("-")[0]} & set(labels):
                warnings.append(f"[{rid}] cookiePolicy: no '{lang}' or '{shown}' label, the English one is used")
        total = len(footer) + (1 if has_cookie else 0)
        if total > max_links:
            errors.append(f"[{rid}] has {total} footer links{' (Cookie Policy included)' if has_cookie else ''} but the footer only has {max_links} slots")
        ids = [l.get("id") for l in footer]
        for dup in {i for i in ids if ids.count(i) > 1}:
            errors.append(f"[{rid}] duplicate link id: '{dup}'")
        order = r.get("footerOrder")
        if order is not None:
            for unknown in [i for i in order if i not in ids and i != "cookie-policy"]:
                errors.append(f"[{rid}] footerOrder: '{unknown}' is not a footer link id")
            for dup in {i for i in order if order.count(i) > 1}:
                errors.append(f"[{rid}] footerOrder: '{dup}' is listed twice")
            unlisted = [i for i in ids if i not in order]
            if unlisted:
                warnings.append(f"[{rid}] footerOrder does not list {', '.join(unlisted)} (shown after the listed links)")
        for i, link in enumerate(footer):
            where = f"[{rid}] footer[{i}] '{link.get('id')}'"
            if not (link.get("url") or "").strip():
                errors.append(f"{where}: empty URL")
            urls.append((f"footer[{i}]", link.get("url", "")))
            labels = link.get("labels") or {}
            source = labels.get("en", "")
            have = set(shared.get(source) or {}) | {"en"} | ({shown} if lang in labels else set())
            for sel in SELECTOR_LANGS - have:
                untranslated.setdefault(source, set()).add(sel)
            needed = "en" if lang.startswith("en") else lang
            if needed not in labels:
                errors.append(f"{where}: missing label for '{needed}' (region language)")
        for where, u in urls:
            if "stageaz." in (u or "").lower():
                errors.append(f"[{rid}] {where}: staging URL ({u})")

        for olang, block in (r.get("overrides") or {}).items():
            for loc, entry in block.items():
                if isinstance(entry, dict):
                    for ph in entry.get("bold", []):
                        if norm(ph) not in norm(entry.get("text", "")):
                            errors.append(f"[{rid}] overrides.{olang}.{loc}: bold phrase '{ph}' is not in the text")

    for source, langs in sorted(untranslated.items()):
        warnings.append(f"[footerLabels] '{source}' has no text for: {', '.join(sorted(langs))} (shown in English)")

    # Dictionaries: tags, missing texts, locators in the experience.
    allowed_tag = re.compile(r"</?(strong|b|em|i)>|<br\s*/?>", re.I)
    english = T.get("en") or {}
    is_url = lambda value: isinstance(value, str) and re.match(r"^https?://", value.strip() or "") is not None
    for lang, block in T.items():
        if lang == "en" or lang.startswith("en-") or "-" in lang and lang not in SELECTOR_LANGS:
            continue
        missing = [k for k, val in english.items() if k not in block and not is_url(val)]
        if missing:
            warnings.append(f"[translations] {lang}: {len(missing)} text(s) English has are missing ({', '.join(missing[:6])}{'…' if len(missing) > 6 else ''}): shown in English")
    for lang, block in T.items():
        for loc, entry in block.items():
            raw = entry.get("text", "") if isinstance(entry, dict) else entry
            if isinstance(raw, str) and not is_url(raw):
                bad = [tag for tag in re.findall(r"<[^>]*>", raw) if not allowed_tag.fullmatch(tag)]
                if bad:
                    warnings.append(f"[translations] {lang}.{loc}: unsupported tag(s) {sorted(set(bad))} (ignored)")
                for tag in ("strong", "b", "em", "i"):
                    if len(re.findall(rf"<{tag}>", raw, re.I)) != len(re.findall(rf"</{tag}>", raw, re.I)):
                        errors.append(f"[translations] {lang}.{loc}: <{tag}> not closed")
            if isinstance(raw, str) and is_url(raw) and not raw.strip().startswith("https://"):
                errors.append(f"[translations] {lang}.{loc}: embed URL must be https ({raw})")
    if manifest is not None:
        locators, embeds = manifest_locators(manifest)
        keys = sorted({k for block in T.values() for k in block} - {"language-label", "language-label-mobile"})
        absent = [k for k in keys if k not in locators]
        if absent:
            warnings.append(f"[translations] {len(absent)} key(s) have no SDK locator in the experience, so they are not shown: {', '.join(absent)}")
        for k in keys:
            if k in embeds:
                for lang, block in T.items():
                    if k in block and not is_url(block[k]):
                        errors.append(f"[translations] {lang}.{k}: '{k}' is an embed, its value must be the player URL")

    for lang, block in T.items():
        for loc, entry in block.items():
            if isinstance(entry, dict):
                for ph in entry.get("bold", []):
                    if norm(ph) not in norm(entry.get("text", "")):
                        errors.append(f"[translations] {lang}.{loc}: bold phrase '{ph}' is not in the text")
                text = entry.get("text", "")
            else:
                text = entry
            if isinstance(text, str) and "\u200b" in text:
                warnings.append(f"[translations] {lang}.{loc}: contains a zero-width space (U+200B)")
    return errors, warnings


def main(argv=None):
    ap = argparse.ArgumentParser(description="Validate regions.json and translations.json")
    ap.add_argument("--regions", default=os.path.join(ROOT, "data", "regions.json"))
    ap.add_argument("--translations", default=os.path.join(ROOT, "data", "translations.json"))
    ap.add_argument("--max-links", type=int, default=11)
    ap.add_argument("--manifest", help="path or URL of manifest.v1.json used to count footer slots")
    a = ap.parse_args(argv)
    sys.stdout.reconfigure(encoding="utf-8")

    regions, translations = load_json(a.regions), load_json(a.translations)
    manifest = load_json(a.manifest) if a.manifest else None
    errors, warnings = check(regions, translations, a.max_links, manifest)

    n = len(regions.get("regions", {}) or {})
    for w in warnings:
        print("WARNING", w)
    for e in errors:
        print("ERROR  ", e)
    print(f"\n{n} regions, {len(translations)} languages — {len(errors)} error(s), {len(warnings)} warning(s)")
    print("RESULT:", "OK" if not errors else "FAIL")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
