# Changes needed in Ceros

To be made in the working copy of the experience, **not** in the live `/100-years` experience. When done, the copy must be **published**: inline mode needs its public `manifest.v1.json` (the preview URL does not work).

The script already works with the current structure (5 slots, current `cml-id`s), but without item 1, regions with more than 5 links are truncated.

## 1. Footer: up to 10 links (required)
Row **"Meta Footer Links"** currently has 7 link slots (`footer-link-1` … `footer-link-7`) and 6 dividers. Only Peru needs more (10).

| Region | Links |
|---|---|
| pe | 10 |
| au, ca, ca-fr, caribbean-islands | 6 |
| all others | ≤ 5 |

Steps:
1. Duplicate the [link group + divider group] pair until there are **10 links and 9 dividers**, alternating.
2. Locators (right panel → *Locator*):
   - links: `footer-link-1` … `footer-link-10` (on the link **group**);
   - link texts (optional): `footer-text-1` … `footer-text-10`;
   - dividers: `footer-divider-1` … `footer-divider-9`. If a divider has no locator, the script uses the element right after the link in the row.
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

## 4. Optional
- Locator `hero-100` on the "100 Y No animation.svg" SVG (`lx0QdKdi`), so the hero animation does not depend on the `cml-id`.

## Not needed (the script works around them)
- Language buttons linking to a non-existent page.
- Timeline `data-sdk-decade` values.
- SEO: pending.

## After publishing the copy
Point the build to the copy's manifest (`python tools/build.py --manifest <copy>/manifest.v1.json …`, and the same in `.github/workflows/pages.yml`) and run `python tools/validate.py --manifest <copy>/manifest.v1.json` to confirm the slot count.
