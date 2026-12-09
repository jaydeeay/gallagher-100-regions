# Changes in Ceros

Made in the working copy of the experience, **not** in the live `/100-years` experience. When done, the copy must be **published**: inline mode needs its public `manifest.v1.json` (the preview URL does not work).

Working copy: `100-years-of-gallagher-miltiligual-copy` (published; the build and the test site use its manifest).

## 1. Footer (done in the working copy)
Row **"Meta Footer Links"** has 11 link slots (`footer-link-1` … `footer-link-11`, `footer-text-1` … `footer-text-11`, `footer-divider-1` … `footer-divider-11`), then the "Do Not Sell or Share My Personal Information - US Residents" link (text locator `cookie-policy`), which the script leaves as it is in Ceros. The region links and the Cookie Policy go in the slots: Peru needs all 11 (10 + Cookie Policy).

To add more slots later: duplicate the [link group + divider group] pair before the "Do Not Sell…" link, and give it the next numbers (`footer-link-12`, `footer-text-12`, `footer-divider-12`). The placeholder text and URL do not matter: the script writes them.

## 2. Closing button "Get started with Gallagher" (done in the working copy)
- Group `abBxhvFD` has the locator `closing-cta` (`closing-homepage-button` is also recognized). With an *Add link* on the group, the script updates its URL; without one, the script makes it clickable.

## 3. Social links (optional)
The script finds every social element by its `cml-id` when it has no locator, so this works today. Locators make it independent of the ids:

| Element | cml-id | Locator | In the working copy |
|---|---|---|---|
| "Find us on social media" heading | `HVDRZQrD` | `footer-social-heading` | done |
| Icons group | `WdxqGDB7` | `footer-social` | missing |
| Facebook | `GNEdjCpm` | `footer-social-facebook` | missing |
| Instagram | `tRozqO5V` | `footer-social-instagram` | set as `footer-social-` (incomplete) |
| YouTube | `gB7KTIaq` | `footer-social-youtube` | missing |
| X | `flSnpHrM` | `footer-social-x` | missing |
| LinkedIn | `teDjR5ul` | `footer-social-linkedin` | done |

Add a placeholder link (*Add link* → `https://www.ajg.com/`) on each icon so the script has an `<a>` to update.

## Not needed (the script works around them)
- Language buttons linking to a non-existent page.
- Timeline `data-sdk-decade` values.
- Page animations on a language change: the script replays the "on view" interactions defined in Ceros, whatever they are.
- SEO: pending.

## After republishing the copy
Run `python tools/validate.py --manifest https://arthur-j-gallagher.ceros.site/100-years-of-gallagher-miltiligual-copy/manifest.v1.json` to confirm the slot count. The build already uses that manifest by default (`tools/build.py`, and therefore `.github/workflows/pages.yml`). If the copy is published under another URL, change `DEFAULT_MANIFEST` in `tools/build.py`.
