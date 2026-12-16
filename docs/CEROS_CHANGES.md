# Changes in Ceros

Experience: `https://arthur-j-gallagher.ceros.site/100-years-of-gallagher` (the build and the test site use its `manifest.v1.json`). Inline mode needs the **published** manifest: after any change in Ceros, republish.

The script finds every element by its **SDK locator** (never by element id), so the same code works on another copy of the experience as long as the locators are kept. `python tools/validate.py --manifest https://arthur-j-gallagher.ceros.site/100-years-of-gallagher/manifest.v1.json` lists the dictionary keys that have no locator.

## Locators the script uses
| Element | Locator | Status |
|---|---|---|
| Hero section (full height) | `hero-section` | done |
| Closing button "Get started with Gallagher" (group "Primary Button") | `closing-cta` | missing (optional: the script uses the group of `closing-button`) |
| Gallagher logo in "Navigation" (top of the page) | `nav-logo` | links to the region home (`closingUrl`); optional: an "Add link" with any URL makes it a real link |
| Gallagher logo in "Footer > Mega Nav" | `footer-logo` | optional: same link as the top logo |
| Footer slots | `footer-link-1…11`, `footer-text-1…11`, `footer-divider-1…11` | done |
| "Find us on social media" heading, icons group, icons | `footer-social-heading`, `footer-social`, `footer-social-facebook`, `-instagram`, `-youtube`, `-x`, `-linkedin` | done |
| Language selector | `language-*`, `language-label`, `language-label-mobile`, `expand-languages`, `languages-content` | done |
| Timeline and decades | `decades-*`, `slides-strip`, `swipe-area`, `slide-1…4`, `decade-*`, `decade-label` | done |
| "Timeline Section" group (the parent of Heading, Mobile v2 and Desktop and Tablet) | `section-timeline` | optional: target of `#timeline` links; without it the script uses the timeline heading |
| Mobile timeline slides | each slide inside `slides-strip` needs its `description-YYYY` text locators: the script takes the slide's decade from that year, so slides can be added or removed in Ceros without code changes | done |
| Texts and the flipbook embed | the keys of `translations.json` (`storybook-embed` on the embed) | done |

## Footer
Row **"Meta Footer Links"** has 11 link slots. The region links and the Cookie Policy go in the slots, in the order of each region's official footer (Peru needs all 11: 10 + Cookie Policy).

To add more slots later: duplicate the [link group + divider group] pair and give it the next numbers (`footer-link-12`, `footer-text-12`, `footer-divider-12`). The placeholder text and URL do not matter: the script writes them.

An extra Ceros link after the slots with the text locator `cookie-policy` (as in the earlier version: "Do Not Sell or Share My Personal Information - US Residents") is shown only in the regions whose footer has a link with the same text. It is not needed: those regions have the link in `regions.json`.

## Social links
Each icon needs a link (*Add link* → any URL) so the script has an `<a>` to update. An icon without its locator keeps its Ceros link (the console lists them).

## Not needed (the script works around them)
- Language buttons linking to a non-existent page.
- Timeline `data-sdk-decade` values.
- SEO: pending.
