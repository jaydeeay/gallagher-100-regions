# Changes needed in Ceros

To be made in the working copy of the experience, **not** in the live `/100-years` experience. When done, the copy must be **published**: inline mode needs its public `manifest.v1.json` (the preview URL does not work).

The script already works with the current structure (5 slots, current `cml-id`s), but without item 1, regions with more than 5 links are truncated.

## 1. Footer: up to 10 links (required)
Row **"Meta Footer Links"** currently has 5 link groups and 4 dividers (`[link, |] ×4 + link`).

| Region | Links |
|---|---|
| pe | 10 |
| au, ca, ca-fr, caribbean-islands | 6 |
| all others | ≤ 5 |

Steps:
1. Duplicate the [link group + divider group] pair until there are **10 links and 9 dividers**, alternating.
2. Locators (right panel → *Locator*):
   - links: `footer-link-1` … `footer-link-10` (on the link **group**);
   - dividers: `footer-divider-1` … `footer-divider-9`.
3. Each link must remain a text with a link (the script changes the URL and the text of the `<a>`). The placeholder text and URL do not matter.
4. Check that the row still wraps on mobile.

Without locators the script uses the current `cml-id`s: new slots are not used until they have a locator.

## 2. Closing button "Get started with Gallagher" (recommended)
- Group `abBxhvFD` (contains the text with locator `closing-button`).
- *Add link* on the **group** with `https://www.ajg.com/` and locator `closing-cta`.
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
