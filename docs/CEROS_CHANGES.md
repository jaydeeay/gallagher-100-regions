# Changes needed in Ceros

To be made in the working copy of the experience, **not** in the live `/100-years` experience. When done, the copy must be **published**: inline mode needs its public `manifest.v1.json` (the preview URL does not work).

The script already works with the current structure, but without item 1, Peru's footer is truncated.

## 1. Footer: up to 11 links (required for Peru)
Row **"Meta Footer Links"** currently has 7 link slots (`footer-link-1` … `footer-link-7`) and 6 dividers. Every region also gets the Cookie Policy as its last link, so the slots needed are:

| Region | Links (Cookie Policy included) |
|---|---|
| pe | 11 (10 + Cookie Policy) |
| au, ca, ca-fr, caribbean-islands | 7 |
| all others | ≤ 5 |

With 7 slots, Peru shows its first 6 links and the Cookie Policy; the browser console lists the links left out.

Steps:
1. Duplicate the [link group + divider group] pair until there are **11 links and 10 dividers**, alternating.
2. Locators (right panel → *Locator*):
   - links: `footer-link-1` … `footer-link-11` (on the link **group**);
   - link texts (optional): `footer-text-1` … `footer-text-11`;
   - dividers: `footer-divider-1` … `footer-divider-10`. If a divider has no locator, the script uses the element right after the link in the row.
3. The placeholder text does not matter, and the text does not need a link: if it has none, the script creates it (same look as a Ceros text link).
4. Check that the row still wraps on mobile.

Without `footer-link-N` locators the script uses the original 5 `cml-id`s.

## 2. Closing button "Get started with Gallagher" (recommended)
- Group `abBxhvFD` (contains the text with locator `closing-button`).
- *Add link* on the **group** with `https://www.ajg.com/` and locator `closing-cta` (`closing-homepage-button` is also recognized).
- Without this it still works (the script makes it clickable), but a real link is more accessible and shows the URL on hover.

## 3. Social links (recommended)
| Element | Current cml-id | Suggested locator |
|---|---|---|
| "Find us on social media" heading | `HVDRZQrD` | `footer-social-heading` |
| Icons group | `WdxqGDB7` | `footer-social` |
| Facebook | `GNEdjCpm` | `footer-social-facebook` |
| Instagram | `tRozqO5V` | `footer-social-instagram` |
| YouTube | `gB7KTIaq` | `footer-social-youtube` |
| X | `flSnpHrM` | `footer-social-x` |
| LinkedIn | `teDjR5ul` | `footer-social-linkedin` |

Add a placeholder link (*Add link* → `https://www.ajg.com/`) on each icon so the script has an `<a>` to update.

## Not needed (the script works around them)
- Language buttons linking to a non-existent page.
- Timeline `data-sdk-decade` values.
- Page animations on a language change: the script replays the "on view" interactions defined in Ceros, whatever they are.
- SEO: pending.

## After publishing the copy
Point the build to the copy's manifest (`python tools/build.py --manifest <copy>/manifest.v1.json …`, and the same in `.github/workflows/pages.yml`) and run `python tools/validate.py --manifest <copy>/manifest.v1.json` to confirm the slot count.
