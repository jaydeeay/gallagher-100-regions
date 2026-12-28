/*
============================================================
GALLAGHER 100 YEARS — HOST SCRIPT (Sitecore + Ceros Flex Inline)
============================================================
Replaces the previous scripts (full height, timeline, language
dropdown scroll, translations and regional configuration) with a
SINGLE Ceros connection, and adds:
  - Region: initial language, closing buttons and logo links, meta-footer
    links, Cookie Policy and social links, from regions.json.
  - A link with #timeline (e.g. /co/100/#timeline, the target of the
    ajg.com/timeline redirects) opens the page and scrolls down to the timeline.
  - Texts per language (English included) from translations.json:
    every key is the SDK locator of a Ceros element. Texts may use
    <strong>, <em> and <br>; for an embed the value is its player URL.

Elements are only found by their SDK locator (never by element id),
so the script works on any copy of the experience that keeps them.

The same snippet goes on every regional page: the region comes from
the page path (/co/100/, /pe/100/, /100/ for the US...), as listed in
regions.json. To force a region, add it to the container:
  <div data-flex-inline ... data-gallagher-region="co"></div>

Optional settings on the same container (no code changes needed):
  data-g100-regions-url, data-g100-translations-url,
  data-g100-debug="true", data-g100-qa="true" (enables ?g100-region=xx)

This code runs on the host page: Ceros Flex Inline does not execute
the Custom HTML stored in the experience.
============================================================
*/

import { connect } from 'https://assets.ceros.site/js/flex-experience-sdk.js';

const VERSION = '1.7.1';

// ==========================================================
// 1. CONFIGURATION
// ==========================================================

const CONFIG = {
  REGIONS_URL: '__G100_DATA_BASE__/regions.json',
  TRANSLATIONS_URL: '__G100_DATA_BASE__/translations.json',
  CONTAINER_SELECTOR: '[data-flex-inline][data-flex-manifest-url]',
  DEBUG: false,
  ALLOW_QA_OVERRIDE: false,      // ?g100-region=xx (testing only)
  CONNECT_TIMEOUT: 15000,
  REVEAL_TIMEOUT: 3000,          // max time hidden while translating on load
  BOLD_RENDER_DELAY: 150,
  BOLD_RETRIES: 6,
  BOLD_RETRY_DELAY: 100,
  MAX_FOOTER_SLOTS: 20,
};

// Full height (formerly script 1)
const FULL_HEIGHT_SECTIONS = [
  { locator: 'hero-section', minHeight: 600, preserveContentHeight: false },
];
const MIN_VALID_VIEWPORT_HEIGHT = 200;

// Timeline + decades (formerly script 2)
const TIMELINE = {
  viewportLocator: 'swipe-area',
  stripLocator: 'slides-strip',
  decadesScrollLocator: 'decades-scroll',
  decadesLabelsLocator: 'decades-labels',
  decadesDotLocator: 'decades-dot',
  decadeLabelLocator: 'decade-label',
  // Each slide of the strip is found in Ceros and gets its decade from the year of its first
  // description-YYYY locator, so slides can be added or removed without changing this code.
  cardWidth: 280,                 // only used when the slides cannot be measured
  cardGap: 48,
  snapDelay: 60,
  snapLockDuration: 250,
  navigationDuration: 700,
  dotAnimationDuration: 250,
};
// Sections a link can open the page at: /100/#timeline. Each entry lists SDK locators, the
// first one shown on the screen wins (the section group first, then its heading).
const SECTION_ANCHORS = {
  timeline: ['section-timeline', 'timeline-heading', 'timeline-heading-1', 'timeline-section'],
};
const ANCHOR_DELAY = 600;          // pause after the page shows before scrolling down (ms)
const ANCHOR_DURATION = 1200;      // length of the scroll animation (ms)
const ANCHOR_SETTLE_TIME = 3000;   // keep the section in place while the page above it loads (ms)

// Language dropdown scroll (formerly script 3)
const DROPDOWN = { containerLocator: 'expand-languages', contentLocator: 'languages-content', maxHeight: 225 };

// Selector languages (formerly script 4)
const LANGUAGES = {
  en: { label: 'EN | English', mobileLabel: 'EN', locator: 'language-en' },
  'fr-ca': { label: 'FR | Français (CA)', mobileLabel: 'FR', locator: 'language-fr-ca' },
  'fr-be': { label: 'FR | Français (BE)', mobileLabel: 'FR', locator: 'language-fr-be' },
  nl: { label: 'NL | Nederlands', mobileLabel: 'NL', locator: 'language-nl' },
  es: { label: 'ES | Español', mobileLabel: 'ES', locator: 'language-es' },
  tr: { label: 'TR | Türkçe', mobileLabel: 'TR', locator: 'language-tr' },
  de: { label: 'DE | Deutsch', mobileLabel: 'DE', locator: 'language-de' },
  sv: { label: 'SE | Svenska', mobileLabel: 'SE', locator: 'language-se' },
  pt: { label: 'PT | Português', mobileLabel: 'PT', locator: 'language-pt' },
  zh: { label: 'ZH | 繁體中文', mobileLabel: 'ZH', locator: 'language-tw' },
  fi: { label: 'FI | Suomi', mobileLabel: 'FI', locator: 'language-fi' },
};
// The texts to translate are the keys of translations.json (SDK locators); these are left out
// because the script writes them itself (language selector).
const SELF_MANAGED_KEYS = new Set(['language-label', 'language-label-mobile']);

const SOCIAL_NETWORKS = ['facebook', 'instagram', 'linkedin', 'x', 'youtube'];

// Fallback region if regions.json fails to load (US / global).
const FALLBACK_REGIONS = {
  defaultRegion: 'us',
  languageFallbacks: { 'fr-ch': 'fr-be' },
  cookiePolicy: { url: 'https://policy.cookiereports.com/7ec1a71b-en-gb.html', labels: { en: 'Cookie Policy' } },
  regions: {
    us: {
      path: '/100/', defaultLanguage: 'en-us', closingUrl: 'https://www.ajg.com/home/', connectUrl: 'https://www.ajg.com/contact-us/',
      footer: [
        { id: 'global-privacy-notice', url: 'https://www.ajg.com/global-privacy-notice/', labels: { en: 'Global Privacy Notice' } },
        { id: 'contact-us', url: 'https://www.ajg.com/contact-us/', labels: { en: 'Contact Us' } },
        { id: 'terms-of-use', url: 'https://www.ajg.com/terms-of-use/', labels: { en: 'Terms of Use' } },
        { id: 'do-not-sell-or-share-my-personal-information-us-residents', url: 'https://policy.cookiereports.com/7ec1a71b-en-gb.html', labels: { en: 'Do Not Sell or Share My Personal Information - US Residents' } },
      ],
      social: {
        facebook: 'https://www.facebook.com/GallagherGlobal/', instagram: 'https://www.instagram.com/gallagherglobal/',
        linkedin: 'https://www.linkedin.com/company/gallagher-global', x: 'https://twitter.com/GallagherGlobal',
        youtube: 'https://www.youtube.com/GallagherGlobal',
      },
    },
  },
};

// ==========================================================
// 2. UTILITIES
// ==========================================================

const container = document.querySelector(CONFIG.CONTAINER_SELECTOR);
const attr = name => container?.getAttribute(name);
if (attr('data-g100-regions-url')) CONFIG.REGIONS_URL = attr('data-g100-regions-url');
if (attr('data-g100-translations-url')) CONFIG.TRANSLATIONS_URL = attr('data-g100-translations-url');
if (attr('data-g100-debug') === 'true') CONFIG.DEBUG = true;
if (attr('data-g100-qa') === 'true') CONFIG.ALLOW_QA_OVERRIDE = true;

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const log = (...args) => { if (CONFIG.DEBUG) console.log('[Gallagher 100]', ...args); };
const warn = (...args) => console.warn('[Gallagher 100]', ...args);
const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const scrollBehavior = () => (reducedMotion.matches ? 'instant' : 'smooth');

let experience = null;

function all(locator) {
  if (!experience) return [];
  try { return experience.findByLocator(locator).toArray(); } catch { return []; }
}
function visual(component) {
  const el = component?.getElement?.();
  if (!el) return null;
  return el.querySelector(':scope > .cml-visual') || el.querySelector('.cml-visual') || el;
}
function show(component) { try { component?.visibility?.show(); } catch {} }
function hide(component) { try { component?.visibility?.hide(); } catch {} }
function rootOf(component) {
  const node = component?.getElement?.()?.getRootNode();
  return node instanceof ShadowRoot ? node : document;
}
function styleHost(root) { return root instanceof ShadowRoot ? root : document.head; }

async function getJSON(url) {
  const response = await fetch(url); // simple GET: no custom headers, no cache-busting
  if (!response.ok) throw new Error(url + ' → HTTP ' + response.status);
  const data = await response.json();
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error(url + ' → invalid JSON');
  return data;
}

// ==========================================================
// 3. FULL HEIGHT (formerly script 1)
// ==========================================================

let heightSections = [];
let resizeFrame = null;

function bindHeights() {
  heightSections = FULL_HEIGHT_SECTIONS.map(config => {
    const element = all(config.locator)[0]?.getElement();
    if (!element) { warn('Section not found:', config.locator); return null; }
    return { ...config, element, originalHeight: Number(element.getAttribute('height')) || 0, lastHeight: null };
  }).filter(Boolean);
  scheduleHeights();
}
function updateHeights() {
  const viewportHeight = Math.round(window.innerHeight);
  if (viewportHeight < MIN_VALID_VIEWPORT_HEIGHT) return;
  heightSections.forEach(section => {
    const minimum = section.preserveContentHeight ? Math.max(section.minHeight, section.originalHeight) : section.minHeight;
    const target = Math.max(viewportHeight, minimum);
    if (target === section.lastHeight) return;
    section.element.setAttribute('height', String(target));
    section.lastHeight = target;
  });
}
function scheduleHeights() {
  if (resizeFrame !== null) cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(() => { resizeFrame = null; updateHeights(); });
}
window.addEventListener('resize', scheduleHeights);
window.visualViewport?.addEventListener('resize', scheduleHeights);

// ==========================================================
// 4. TIMELINE + DECADES (formerly script 2)
// ==========================================================

// Slides of the mobile strip, in order, with their decade (from description-YYYY).
function readTimelineSlides(strip) {
  const slides = [...strip.querySelectorAll('[cml-id]')].filter(el => el.parentElement?.closest('[cml-id]') === strip && el.tagName !== 'CML-DEFS');
  let decade = null;
  const result = slides.map(el => {
    const year = /^description-(\d{4})/.exec(el.querySelector('[cml-locator^="description-"]')?.getAttribute('cml-locator') || '')?.[1];
    if (year) decade = Math.floor(Number(year) / 10) * 10 + 's';
    return { element: el, decade, dated: !!year };
  });
  // Trailing elements without a date (e.g. a spacer) are not slides.
  while (result.length && !result[result.length - 1].dated) result.pop();
  return result.filter(slide => slide.decade);
}

function bindTimeline(signal) {
  const C = TIMELINE;
  const timelineC = all(C.viewportLocator)[0];
  const stripC = all(C.stripLocator)[0];
  const decadesC = all(C.decadesScrollLocator)[0];
  const labelsC = all(C.decadesLabelsLocator)[0];
  const dotC = all(C.decadesDotLocator)[0];
  if (!timelineC || !stripC || !decadesC || !labelsC || !dotC) { warn('Timeline: missing locators.'); return; }

  const timeline = visual(timelineC);
  const strip = visual(stripC);
  const decadesScroll = visual(decadesC);
  const labelsRoot = labelsC.getElement();
  const dotVisual = visual(dotC);
  if (!timeline || !strip || !decadesScroll || !labelsRoot || !dotVisual) { warn('Timeline: elements not available.'); return; }

  const slides = readTimelineSlides(stripC.getElement());
  if (!slides.length) { warn('Timeline: no slides with a description-YYYY locator in', C.stripLocator); return; }
  const DECADES = [];
  slides.forEach((slide, index) => { if (!DECADES.some(d => d.decade === slide.decade)) DECADES.push({ decade: slide.decade, firstCard: index }); });
  const DECADE_NAMES = DECADES.map(item => item.decade);
  // Distance between two slides, measured (it is 0 while the mobile timeline is hidden).
  const slideStep = () => {
    if (slides.length > 1) {
      const box = el => el.querySelector(':scope > .cml-visual') || el;
      const a = box(slides[0].element), b = box(slides[1].element);
      const step = b.getBoundingClientRect().left - a.getBoundingClientRect().left;
      if (step > 0) return step;
    }
    return C.cardWidth + C.cardGap;
  };

  const scrollStyle = {
    overflowX: 'auto', overflowY: 'hidden', scrollSnapType: 'none', scrollBehavior: 'auto',
    webkitOverflowScrolling: 'touch', overscrollBehaviorX: 'contain', touchAction: 'auto', scrollbarWidth: 'none',
  };
  Object.assign(timeline.style, scrollStyle);
  Object.assign(decadesScroll.style, scrollStyle);
  strip.style.transition = 'none';
  dotVisual.style.transition = reducedMotion.matches ? 'none' : `translate ${C.dotAnimationDuration}ms ease-out`;

  // Decade labels that have the "Active" state (inside decades-labels).
  const decadeLabels = new Map();
  for (const component of all(C.decadeLabelLocator)) {
    const decade = String(component.getData('decade') || '').trim();
    if (!DECADE_NAMES.includes(decade)) continue;
    let states = [];
    try { states = component.states?.list() || []; } catch {}
    const element = component.getElement();
    if (!element || !states.includes('Active') || !labelsRoot.contains(element)) continue;
    const existing = decadeLabels.get(decade);
    const rect = element.getBoundingClientRect();
    const isVisible = rect.width > 0 && rect.height > 0;
    if (existing && !isVisible) continue;
    if (existing) {
      const r = existing.element.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) continue;
    }
    decadeLabels.set(decade, { component, element, visual: visual(component) });
  }
  if (decadeLabels.size !== DECADES.length) warn('Timeline: expected', DECADES.length, 'decade labels, found', decadeLabels.size);

  let activeDecade = null;
  let snapTimer = null, snapLockTimer = null, navigationTimer = null;
  let isTouching = false, isSnapping = false, isNavigating = false;
  signal.addEventListener('abort', () => { clearTimeout(snapTimer); clearTimeout(snapLockTimer); clearTimeout(navigationTimer); });

  const getMaxScroll = el => Math.max(0, el.scrollWidth - el.clientWidth);
  const getCurrentCard = () => clamp(Math.round(timeline.scrollLeft / slideStep()), 0, slides.length - 1);
  function getDecadeFromCard(index) {
    let decade = DECADES[0].decade;
    for (const item of DECADES) { if (index >= item.firstCard) decade = item.decade; else break; }
    return decade;
  }
  function centerDecade(decade) {
    const label = decadeLabels.get(decade);
    if (!label) return;
    const labelRect = (label.visual || label.element).getBoundingClientRect();
    const viewportRect = decadesScroll.getBoundingClientRect();
    const maxScroll = getMaxScroll(decadesScroll);
    let target = decadesScroll.scrollLeft + (labelRect.left + labelRect.width / 2) - (viewportRect.left + viewportRect.width / 2);
    if (decade === DECADE_NAMES[0]) target = 0;
    if (decade === DECADE_NAMES[DECADE_NAMES.length - 1]) target = maxScroll;
    decadesScroll.scrollTo({ left: clamp(target, 0, maxScroll), behavior: scrollBehavior() });
  }
  function setActiveDecade(decade, force = false) {
    if (!force && activeDecade === decade) return;
    decadeLabels.forEach((label, name) => {
      try {
        if (name === decade) { label.component.states.activate('Active'); label.element.setAttribute('aria-current', 'true'); }
        else { label.component.states.deactivate('Active'); label.element.removeAttribute('aria-current'); }
      } catch (error) { warn('Timeline: label state', name, error); }
    });
    try { dotC.states.activate(decade); } catch (error) { warn('Timeline: dot state', error); }
    activeDecade = decade;
    requestAnimationFrame(() => centerDecade(decade));
  }
  const syncDecade = () => setActiveDecade(getDecadeFromCard(getCurrentCard()));
  const clearSnapTimer = () => { if (snapTimer) { clearTimeout(snapTimer); snapTimer = null; } };
  const clearSnapLock = () => { if (snapLockTimer) { clearTimeout(snapLockTimer); snapLockTimer = null; } isSnapping = false; };
  function snapToNearestCard() {
    if (isTouching || isSnapping || isNavigating) return;
    const target = clamp(getCurrentCard() * slideStep(), 0, getMaxScroll(timeline));
    if (Math.abs(timeline.scrollLeft - target) < 2) { syncDecade(); return; }
    isSnapping = true;
    timeline.scrollTo({ left: target, behavior: scrollBehavior() });
    clearTimeout(snapLockTimer);
    snapLockTimer = setTimeout(() => { isSnapping = false; syncDecade(); }, C.snapLockDuration);
  }
  function scheduleSnap() {
    if (isTouching || isSnapping || isNavigating) return;
    clearSnapTimer();
    snapTimer = setTimeout(() => { snapTimer = null; snapToNearestCard(); }, C.snapDelay);
  }
  function navigateToDecade(decade) {
    const entry = DECADES.find(item => item.decade === decade);
    if (!entry) return;
    clearSnapTimer(); clearSnapLock(); clearTimeout(navigationTimer);
    isNavigating = true;
    setActiveDecade(decade, true);
    timeline.scrollTo({ left: clamp(entry.firstCard * slideStep(), 0, getMaxScroll(timeline)), behavior: scrollBehavior() });
    navigationTimer = setTimeout(() => { isNavigating = false; syncDecade(); }, C.navigationDuration);
  }

  const opts = { signal };
  const passive = { passive: true, signal };
  decadeLabels.forEach((label, decade) => {
    const el = label.element;
    el.style.cursor = 'pointer';
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    el.setAttribute('aria-label', 'Show ' + decade + ' events');
    el.addEventListener('click', () => navigateToDecade(decade), opts);
    el.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); navigateToDecade(decade); }
    }, opts);
  });
  timeline.addEventListener('touchstart', () => {
    isTouching = true; clearSnapTimer(); clearSnapLock();
    clearTimeout(navigationTimer); navigationTimer = null; isNavigating = false;
  }, passive);
  timeline.addEventListener('touchend', () => { isTouching = false; scheduleSnap(); }, passive);
  timeline.addEventListener('touchcancel', () => { isTouching = false; scheduleSnap(); }, passive);
  timeline.addEventListener('scroll', () => { if (!isTouching && !isSnapping && !isNavigating) scheduleSnap(); }, passive);

  requestAnimationFrame(() => requestAnimationFrame(() => setActiveDecade(getDecadeFromCard(getCurrentCard()), true)));
  log('Timeline ready:', slides.length, 'slides,', decadeLabels.size, 'decades');
}

// ==========================================================
// 5. LANGUAGE DROPDOWN SCROLL (formerly script 3)
// ==========================================================

function bindDropdown(signal) {
  const containerC = all(DROPDOWN.containerLocator)[0];
  const contentC = all(DROPDOWN.contentLocator)[0];
  const containerRoot = containerC?.getElement();
  const box = visual(containerC);
  const content = visual(contentC);
  if (!containerRoot || !box || !content) { warn('Language dropdown: missing locators.'); return; }

  function enableScrolling() {
    Object.assign(box.style, {
      maxHeight: DROPDOWN.maxHeight + 'px', overflowY: 'auto', overflowX: 'hidden',
      webkitOverflowScrolling: 'touch', touchAction: 'pan-y', overscrollBehaviorY: 'contain', scrollbarWidth: 'none',
    });
    content.style.flexShrink = '0';
    const host = styleHost(containerRoot.getRootNode());
    if (!host.querySelector('#g100-language-scroll-style')) {
      const style = document.createElement('style');
      style.id = 'g100-language-scroll-style';
      style.textContent = '[cml-locator~="expand-languages"] > .cml-visual::-webkit-scrollbar{display:none}';
      host.appendChild(style);
    }
  }
  const mutation = new MutationObserver(() => requestAnimationFrame(enableScrolling));
  mutation.observe(containerRoot, { attributes: true, attributeFilter: ['visibility', 'class', 'style'] });
  const resize = new ResizeObserver(enableScrolling);
  resize.observe(box);
  signal.addEventListener('abort', () => { mutation.disconnect(); resize.disconnect(); });
  enableScrolling();
}

// ==========================================================
// 6. REGION
// ==========================================================

let regionsData = FALLBACK_REGIONS;
let translations = {};
let regionId = null;
let region = null;

function resolveRegion() {
  const R = regionsData.regions || {};
  const params = new URLSearchParams(location.search);
  const qa = CONFIG.ALLOW_QA_OVERRIDE && params.get('g100-region');
  if (qa && R[qa]) return [qa, 'QA parameter'];
  const fromAttr = attr('data-gallagher-region');
  if (fromAttr && R[fromAttr]) return [fromAttr, 'attribute'];
  if (fromAttr) warn('Unknown region in data-gallagher-region:', fromAttr);
  // Page path: the longest match wins (/co/100/ before /100/).
  const path = location.pathname.replace(/\/?$/, '/').toLowerCase();
  const match = Object.entries(R)
    .filter(([, r]) => r.path && path.endsWith(r.path.toLowerCase()))
    .sort((a, b) => b[1].path.length - a[1].path.length)[0];
  if (match) return [match[0], 'path'];
  return [regionsData.defaultRegion, 'default'];
}

// Content language: specific (es-pe) → languageFallbacks → base (es) → Ceros English.
function contentLanguage(code, seen = new Set()) {
  if (!code || seen.has(code)) return 'en';
  seen.add(code);
  if (code === 'en' || code.startsWith('en-')) return 'en';
  if (translations[code]) return code;
  const fallbacks = regionsData.languageFallbacks || {};
  if (fallbacks[code]) return contentLanguage(fallbacks[code], seen);
  const base = code.split('-')[0];
  return translations[base] ? base : 'en';
}
// English variant with its own texts (en-gb: British spelling), or null. It only
// lists the texts that differ; the rest stays as in Ceros. languageFallbacks
// can point other English regions to it (e.g. "en-au": "en-gb").
function englishVariant(code, seen = new Set()) {
  if (!code || seen.has(code) || !code.startsWith('en-')) return null;
  seen.add(code);
  if (translations[code]) return code;
  return englishVariant((regionsData.languageFallbacks || {})[code], seen);
}
// Selector button that represents a language (fr-ch → fr-be, es-pe → es, en-gb → en).
function selectorLanguage(code, seen = new Set()) {
  if (!code || seen.has(code)) return 'en';
  seen.add(code);
  if (LANGUAGES[code]) return code;
  const fallbacks = regionsData.languageFallbacks || {};
  if (fallbacks[code]) return selectorLanguage(fallbacks[code], seen);
  const base = code.split('-')[0];
  return LANGUAGES[base] ? base : 'en';
}

// --- Component links (CTA and social) ----------------------

function applyComponentLink(component, url, newTab) {
  applyElementLink(component?.getElement?.(), url, newTab);
}
function applyElementLink(el, url, newTab) {
  if (!el || !url) return;
  const target = newTab ? '_blank' : '_self';
  const anchor = [...el.querySelectorAll('a.cml-navigation')].find(a => a.parentElement?.closest('[cml-id]') === el);
  if (anchor) {
    // The component has an "Add link" in Ceros: change the URL it renders.
    el.currentNavigationHref = url;
    el.currentNavigationTarget = target;
    anchor.setAttribute('href', url);
    anchor.target = target;
    if (newTab) anchor.rel = 'noopener'; else anchor.removeAttribute('rel');
    delete el.dataset.g100Href;
    return;
  }
  // No link in Ceros: make it clickable (click, Enter, Space) and navigate to the URL.
  el.dataset.g100Href = url;
  el.dataset.g100NewTab = newTab ? '1' : '';
  el.setAttribute('role', 'link');
  el.setAttribute('tabindex', '0');
  el.style.cursor = 'pointer';
}
function navigateTo(url, newTab) {
  if (newTab) window.open(url, '_blank', 'noopener');
  else window.location.assign(url);
}

// --- Footer --------------------------------------------------

let footerSlots = [];
let footerFixed = null; // Ceros item after the slots, not written by the script
let footerObserver = null;
let footerResize = null;
let dividerFrame = null;

function findFooterSlots() {
  const slots = [];
  for (let n = 1; n <= CONFIG.MAX_FOOTER_SLOTS; n++) {
    const link = all('footer-link-' + n)[0];
    if (!link) break;
    slots.push({
      group: link,
      text: all('footer-text-' + n)[0] || null,
      divider: all('footer-divider-' + n)[0] || null,
    });
  }
  if (!slots.length) { warn('Footer: no SDK locators footer-link-1, footer-link-2… in the experience.'); return slots; }
  return slots;
}

// The group has its own "Add link" in Ceros (the whole group is a link).
function groupNavigation(slot) {
  const el = slot.group?.getElement();
  return el ? [...el.querySelectorAll('a.cml-navigation')].find(a => a.parentElement?.closest('[cml-id]') === el) || null : null;
}
function slotParagraph(slot) {
  const root = slot.group?.getElement();
  const textEl = slot.text?.getElement?.() || root?.querySelector('cml-text');
  if (!textEl) return null;
  return (textEl.querySelector('.text-container.text-host') || textEl).querySelector('p, h1, h2, h3, h4, h5, h6');
}
// Link inside the footer text. If the text has none in Ceros, one is created (same look: class cml-link).
function slotAnchor(slot, create = false) {
  const root = slot.group?.getElement();
  if (!root) return null;
  const existing = root.querySelector('a.cml-link');
  if (existing || !create || groupNavigation(slot)) return existing;
  const p = slotParagraph(slot);
  if (!p) return null;
  const anchor = document.createElement('a');
  anchor.className = 'cml-link';
  while (p.firstChild) anchor.appendChild(p.firstChild);
  p.appendChild(anchor);
  return anchor;
}

// Link text: the region's own text in the current language first, then the shared
// translations (regions.json "footerLabels", keyed by the link's source text), then English.
function footerLabel(link) {
  const labels = link.labels || {};
  const lang = currentLanguage;
  const dictKey = contentLanguage(lang);
  const sameFamily = lang.split('-')[0] === region.defaultLanguage.split('-')[0];
  const shared = regionsData.footerLabels?.[labels.en] || {};
  // labels.en is the source text, not always English (e.g. Peruvian links): shared.en first.
  // A regional label that is just the English text (some official footers keep it in
  // English) gives way to the translation, so every link is shown in the page's language.
  const own = (lang !== 'en' ? labels[lang] : undefined)
    ?? (dictKey !== 'en' ? labels[dictKey] : undefined)
    ?? (sameFamily ? labels[region.defaultLanguage] : undefined);
  const label = (own !== undefined && !(own === labels.en && dictKey !== 'en' && shared[dictKey]) ? own : undefined)
    ?? shared[dictKey]
    ?? labels.en ?? Object.values(labels)[0] ?? '';
  return link.policyLanguage ? label + policyNote(link.policyLanguage) : label;
}
const baseLanguage = code => String(code || '').split('-')[0];
// The Cookie Policy opens in the region's language: when the page is shown in another
// language, its label says so, e.g. "Cookie Policy (in Spanish)" (regions.json
// cookiePolicy.languageNotes[policy language][shown language]).
function policyNote(policyLanguage) {
  const shown = contentLanguage(currentLanguage);
  if (baseLanguage(shown) === policyLanguage) return '';
  const note = regionsData.cookiePolicy?.languageNotes?.[policyLanguage]?.[shown];
  if (!note) return '';
  return /^[\u3000-\u303f\uff00-\uffef]/.test(note) ? note : ' ' + note; // full-width brackets: no space
}
function setAnchorText(anchor, text) {
  if (anchor.childNodes.length === 1 && anchor.firstChild.nodeType === Node.TEXT_NODE) {
    if (anchor.firstChild.nodeValue !== text) anchor.firstChild.nodeValue = text;
  } else if (anchor.textContent !== text) {
    anchor.textContent = text; // never setText: it would remove the <a>
  }
}
function writeSlot(slot) {
  const link = slot.link;
  if (!link) return;
  if (slot.fixed) {
    // Ceros link after the slots: only its text changes (URL and target stay as in Ceros).
    const anchor = slot.group?.getElement()?.querySelector('a.cml-link');
    const text = footerLabel(link);
    if (anchor && anchor.textContent !== text) {
      setAnchorText(anchor, text);
      if (text !== link.labels.en) anchor.removeAttribute('aria-label');
    }
    return;
  }
  const nav = groupNavigation(slot);
  if (nav) {
    // Whole group is a Ceros link: update its URL and the text inside.
    const el = slot.group.getElement();
    applyComponentLink(slot.group, link.url, !!link.newTab);
    if (link.type === 'cookie-policy') { el.dataset.g100Cookie = link.url; nav.classList.add(COOKIE_CLASS); }
    else { delete el.dataset.g100Cookie; nav.classList.remove(COOKIE_CLASS); }
    const p = slotParagraph(slot);
    if (p && p.textContent !== footerLabel(link)) p.textContent = footerLabel(link);
    return;
  }
  const anchor = slotAnchor(slot, true);
  if (!anchor) return;
  const url = link.url;
  if (anchor.getAttribute('href') !== url) anchor.setAttribute('href', url);
  anchor.target = link.newTab ? '_blank' : '_self';
  if (link.newTab) anchor.rel = 'noopener'; else anchor.removeAttribute('rel');
  if (link.type === 'cookie-policy') { anchor.dataset.g100Cookie = url; anchor.classList.add(COOKIE_CLASS); }
  else { delete anchor.dataset.g100Cookie; anchor.classList.remove(COOKIE_CLASS); }
  anchor.removeAttribute('aria-label');
  setAnchorText(anchor, footerLabel(link));
}
function updateFooterLabels() { [...footerSlots, ...(footerFixed ? [footerFixed] : [])].forEach(writeSlot); }

// Hide the dividers left at the end or at the start of a line when the row wraps.
// One at the end only turns invisible: without its space the next link could move up to that
// line and lose its divider. One at the start is removed, so the line keeps its left edge.
function fixDividerWraps() {
  const used = [...footerSlots.filter(s => s.link), ...(footerFixed ? [footerFixed] : [])];
  used.forEach(s => {
    const v = visual(s.divider);
    if (v) { v.style.removeProperty('display'); v.style.removeProperty('visibility'); }
  });
  const isBelow = (rect, other) => rect.top >= other.bottom - 2;
  // In order and measuring each time: removing a divider can move the links after it.
  for (let i = 0; i < used.length - 1; i++) {
    const v = visual(used[i].divider);
    const link = visual(used[i].group)?.getBoundingClientRect();
    const next = visual(used[i + 1].group)?.getBoundingClientRect();
    if (!v || !link || !next || !isBelow(next, link)) continue;
    if (isBelow(v.getBoundingClientRect(), link)) v.style.setProperty('display', 'none', 'important');
    else v.style.setProperty('visibility', 'hidden', 'important');
  }
}
function scheduleDividerFix() {
  if (dividerFrame !== null) cancelAnimationFrame(dividerFrame);
  dividerFrame = requestAnimationFrame(() => { dividerFrame = null; fixDividerWraps(); });
}

function sameText(text) { return String(text || '').replace(/\s+/g, ' ').trim().toLowerCase(); }
function applyFooter(signal) {
  const slots = findFooterSlots();
  // Ceros element after the slots (locator "cookie-policy", today "Do Not Sell or Share My
  // Personal Information"): its URL stays as in Ceros. It is shown only in the regions whose
  // footer has a link with the same text (US, Gallagher Re, Gallagher Specialty) and hidden in the rest.
  const fixedText = all('cookie-policy')[0];
  const fixed = fixedText || null;
  // Its original Ceros text (kept on the element, as the script translates it).
  const fixedEl = fixedText?.getElement();
  let fixedSource = fixedEl?.dataset.g100Source || '';
  if (fixedEl && !fixedSource) {
    try { fixedSource = String(fixedText.text?.getText() ?? fixedEl.querySelector('a')?.textContent ?? '').trim(); } catch {}
    if (fixedSource) fixedEl.dataset.g100Source = fixedSource;
  }
  const fixedLabel = sameText(fixedSource);
  const regionHasFixed = !!fixedLabel
    && (region.footer || []).some(link => Object.values(link.labels || {}).some(label => sameText(label) === fixedLabel));
  if (fixed && !regionHasFixed) hide(fixed);
  const fixedShown = !!fixed && regionHasFixed && isRendered(fixed);
  // Region links to CookieReports (e.g. "Do Not Sell or Share My Personal Information") work the same way.
  // A region link with the same text as that Ceros element is skipped, so it is not shown twice.
  const regionLinks = (region.footer || [])
    .filter(link => !fixedLabel || !Object.values(link.labels || {}).some(label => sameText(label) === fixedLabel))
    .map(link => isCookieReportsUrl(link.url) ? { ...link, type: 'cookie-policy', url: cookiePageUrl(link.url) } : link);
  const cookie = cookiePolicyLink();
  // Order of the region's official footer (footerOrder: link ids and 'cookie-policy').
  // Links it does not list go last, in data order; so does the Cookie Policy if it is not listed.
  const order = region.footerOrder || [];
  const rank = link => { const at = order.indexOf(link.id); return at < 0 ? order.length : at; };
  const links = [...regionLinks, ...(cookie ? [cookie] : [])]
    .map((link, at) => ({ link, at }))
    .sort((a, b) => rank(a.link) - rank(b.link) || a.at - b.at)
    .map(item => item.link);
  // Too many links for the slots: the last region links are left out, never the Cookie Policy.
  const dropped = [];
  while (links.length > slots.length) {
    const at = links.map(l => l === cookie).lastIndexOf(false);
    if (at < 0) { links.length = slots.length; break; }
    dropped.unshift(links.splice(at, 1)[0]);
  }
  if (dropped.length) {
    warn(`Region "${regionId}" has ${regionLinks.length} footer links${cookie ? ' plus the Cookie Policy' : ''} `
      + `but the Ceros footer only has ${slots.length} slots (footer-link-1..${slots.length}); `
      + `not shown: ${dropped.map(l => l.id).join(', ')}. Add slots in Ceros to show them all.`);
  }
  slots.forEach((slot, i) => { slot.link = links[i] || null; });
  footerSlots = slots;
  // A divider is shown when a visible item follows it in the row.
  const last = fixedShown ? footerSlots.length : footerSlots.reduce((at, slot, i) => (slot.link ? i : at), -1);
  footerSlots.forEach((slot, i) => {
    if (slot.link) { show(slot.group); writeSlot(slot); } else hide(slot.group);
    if (slot.divider) { if (slot.link && i < last) show(slot.divider); else hide(slot.divider); }
  });
  footerFixed = fixedShown
    ? { group: fixed, link: { id: 'ceros-fixed', labels: { en: fixedSource } }, divider: null, fixed: true } : null;
  if (footerFixed && fixedSource) writeSlot(footerFixed);
  const used = footerSlots.filter(slot => slot.link).length;

  // If Ceros re-renders a footer text, re-apply it.
  footerObserver = new MutationObserver(() => {
    footerSlots.forEach(s => {
      if (!s.link) return;
      if (groupNavigation(s)) { if (slotParagraph(s)?.textContent !== footerLabel(s.link)) writeSlot(s); return; }
      const a = slotAnchor(s);
      if (!a || a.getAttribute('href') !== s.link.url || a.textContent !== footerLabel(s.link)) writeSlot(s);
    });
    if (footerFixed) writeSlot(footerFixed); // only writes when the text differs
  });
  [...footerSlots, ...(footerFixed ? [footerFixed] : [])].forEach(s => {
    const el = s.group?.getElement();
    if (el) footerObserver.observe(el, { childList: true, subtree: true });
  });
  // The lines change with the width of the row and of each link (fonts, language). Only .cml-visual
  // elements have a size: their Ceros parents are "display: contents" and never report a resize.
  footerResize = new ResizeObserver(scheduleDividerFix);
  const items = [...footerSlots.filter(s => s.link), ...(footerFixed ? [footerFixed] : [])].map(s => visual(s.group)).filter(Boolean);
  const row = items[0]?.parentElement?.closest('.cml-visual');
  [row, ...items].forEach(el => { if (el) footerResize.observe(el); });
  signal.addEventListener('abort', () => { footerObserver?.disconnect(); footerResize?.disconnect(); });
  scheduleDividerFix();
  log('Footer:', used, 'of', footerSlots.length, 'slots used');
}

// --- Cookie Policy ------------------------------------------

// Every region has a Cookie Policy link (regions.json "cookiePolicy", which a region
// can override or turn off with false), placed as in its official footer
// ("footerOrder"). It opens the policy in the region's language, whatever language
// the page is shown in. Other footer links to policy.cookiereports.com are handled
// the same way.
// On ajg.com, CookieReports opens its cookie panel when a link to
// policy.cookiereports.com is clicked, but it looks for those links in the
// page (document), and the Ceros footer is inside a shadow root it cannot see.
// So the footer link keeps its real href (and the CookieReportsLink class),
// and a click on it is passed to a hidden copy of the link in the page, which
// CookieReports handles as its own. Without CookieReports (e.g. the test
// site), the policy page opens in a new tab.
const COOKIE_CLASS = 'CookieReportsLink';
let cookieProxy = null;

function isCookieReportsUrl(url) {
  try { return new URL(url, location.href).hostname === 'policy.cookiereports.com'; } catch { return false; }
}
function cookiePageUrl(url) {
  // A panel script URL (…/<id>_panel-<lang>.js) is turned into its policy page (…/<id>-<lang>.html).
  return /\.js(\?|#|$)/.test(url) ? url.replace('_panel-', '-').replace(/\.js(?=\?|#|$)/, '.html') : url;
}
function cookiePolicyLink() {
  const base = regionsData.cookiePolicy;
  const own = region.cookiePolicy;
  if (!base && !own || own === false) return null;
  const url = (own && own.url) || base?.url;
  if (!url) return null;
  // A region with its own policy (own.url) never takes the pages of the shared one.
  const urls = own && own.url ? { ...(own.urls || {}) } : { ...(base?.urls || {}), ...((own && own.urls) || {}) };
  // The page in the region's language ("urls"), otherwise "url" (English).
  const key = [region.defaultLanguage, contentLanguage(region.defaultLanguage)].find(k => urls[k]);
  return {
    id: 'cookie-policy',
    type: 'cookie-policy',
    url: cookiePageUrl(key ? urls[key] : url),
    policyLanguage: key ? baseLanguage(key) : 'en',
    labels: { ...(base?.labels || {}), ...((own && own.labels) || {}) },
  };
}
function openCookiePolicy(url) {
  if (!cookieProxy || !cookieProxy.isConnected) {
    cookieProxy = document.createElement('a');
    cookieProxy.className = COOKIE_CLASS;
    cookieProxy.hidden = true;
    cookieProxy.setAttribute('aria-hidden', 'true');
    cookieProxy.tabIndex = -1;
    document.body.appendChild(cookieProxy);
  }
  cookieProxy.href = url;
  // CookieReports stops the click when it handles it; if it reaches window, nobody did.
  let unhandled = false;
  const fallback = event => { if (event.target === cookieProxy) { unhandled = true; event.preventDefault(); } };
  window.addEventListener('click', fallback);
  try { cookieProxy.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window })); }
  finally { window.removeEventListener('click', fallback); }
  if (unhandled) window.open(url, '_blank', 'noopener');
}

// --- Social links --------------------------------------------

// SDK locators: footer-social-heading, footer-social (the row of icons, optional) and
// footer-social-<network>. An icon without its locator keeps its Ceros link.
function applySocial() {
  const social = region.social || {};
  const heading = all('footer-social-heading')[0];
  const group = all('footer-social')[0] || null;
  const icons = Object.fromEntries(SOCIAL_NETWORKS.map(net => [net, all('footer-social-' + net)[0] || null]));
  const missing = SOCIAL_NETWORKS.filter(net => !icons[net]).map(net => 'footer-social-' + net);
  if (missing.length) warn('Social links: no SDK locator', missing.join(', '), '— those icons keep their Ceros link.');
  const available = SOCIAL_NETWORKS.filter(net => social[net]);
  if (!available.length) { hide(heading); hide(group); Object.values(icons).forEach(hide); return; }
  show(heading); show(group);
  SOCIAL_NETWORKS.forEach(net => {
    const icon = icons[net];
    if (!icon) return;
    if (social[net]) {
      show(icon);
      applyComponentLink(icon, social[net], true);
      icon.getElement()?.setAttribute('aria-label', net === 'x' ? 'X' : net[0].toUpperCase() + net.slice(1));
    } else hide(icon);
  });
}

// --- Closing button ------------------------------------------

// Primary button: the region's "Connect with us" page (connectUrl). Secondary button: the
// region home (closingUrl). SDK locators: closing-button-1 / closing-button-2 on the buttons
// (the link), closing-cta-1 / closing-cta-2 on their texts (translated).
const CLOSING_BUTTONS = [
  { locator: 'closing-button-1', url: () => region.connectUrl || region.closingUrl },
  { locator: 'closing-button-2', url: () => region.closingUrl },
];
function applyClosingCta() {
  CLOSING_BUTTONS.forEach(({ locator, url }) => {
    const button = all(locator)[0];
    if (!button) { warn('Closing button: no SDK locator', locator + '.'); return; }
    applyComponentLink(button, url(), homeLinkNewTab());
  });
}
// The closing buttons and the logos open in a new tab unless regions.json sets
// "homeLink": { "newTab": false }.
function homeLinkNewTab() { return regionsData.homeLink?.newTab !== false; }

// --- Gallagher logo (top navigation, and the footer one if it has a locator) ---------------
// Links to the region's home, like the closing button (same tab setting).
const LOGO_LOCATORS = ['nav-logo', 'footer-logo'];

function applyLogoLinks() {
  if (!all('nav-logo').length) warn('Logo: no SDK locator nav-logo.');
  if (!region.closingUrl) return;
  LOGO_LOCATORS.forEach(locator => all(locator).forEach(logo => applyComponentLink(logo, region.closingUrl, homeLinkNewTab())));
}

// --- Delegated clicks (links without <a>, Cookie Policy, dead links) ----

function bindClicks(root, signal) {
  root.addEventListener('click', event => {
    const path = event.composedPath();
    const cookie = path.find(n => n.dataset?.g100Cookie);
    if (cookie) {
      event.preventDefault();
      event.stopPropagation();
      openCookiePolicy(cookie.dataset.g100Cookie);
      return;
    }
    // EN/ES link to a non-existent page in Ceros: cancel it (the language switch still runs).
    const deadLink = path.find(n => n.tagName === 'A' && n.classList?.contains('cml-navigation') && n.getAttribute('href') === '#');
    if (deadLink && path.some(n => /^language-/.test(n.getAttribute?.('cml-locator') || ''))) event.preventDefault();
    const linked = path.find(n => n.dataset?.g100Href);
    if (linked) { event.preventDefault(); navigateTo(linked.dataset.g100Href, linked.dataset.g100NewTab === '1'); }
  }, { capture: true, signal });
  root.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const path = event.composedPath();
    const cookie = path.find(n => n.dataset?.g100Cookie);
    if (cookie && !path.some(n => n.tagName === 'A')) { event.preventDefault(); openCookiePolicy(cookie.dataset.g100Cookie); return; }
    const linked = path.find(n => n.dataset?.g100Href);
    if (linked) { event.preventDefault(); navigateTo(linked.dataset.g100Href, linked.dataset.g100NewTab === '1'); }
  }, { capture: true, signal });
}

// ==========================================================
// 7. LANGUAGES (formerly script 4)
// ==========================================================

let currentLanguage = 'en';      // logical language (may be regional: es-pe)
let contentKeys = [];            // keys of translations.json = SDK locators to translate
let originalEnglish = {};        // Ceros content of each locator, captured once
let isChangingLanguage = false;
let formattingVersion = 0;
const hiddenByEmpty = new Set();

function collectContentKeys() {
  const keys = new Set();
  Object.values(translations).forEach(block => Object.keys(block).forEach(key => keys.add(key)));
  SELF_MANAGED_KEYS.forEach(key => keys.delete(key));
  contentKeys = [...keys];
}

// --- Dictionary entries -----------------------------------------
// An entry is a string, plain or with <strong>/<b>, <em>/<i> and <br> (other tags are
// ignored), or { text, bold: [phrases] }. It becomes { text, bold, italic }.
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
function decodeEntities(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code) => {
    if (code[0] !== '#') return ENTITIES[code.toLowerCase()] ?? match;
    const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
    return Number.isFinite(n) ? String.fromCodePoint(n) : match;
  });
}
function parseRichText(source) {
  let text = '';
  const ranges = { bold: [], italic: [] };
  const depth = { bold: 0, italic: 0 };
  const start = { bold: 0, italic: 0 };
  source.split(/(<[^>]*>)/).forEach(token => {
    if (!token) return;
    const tag = /^<\s*(\/?)\s*([a-z0-9]+)[^>]*>$/i.exec(token);
    if (!tag) { text += decodeEntities(token); return; }
    const name = tag[2].toLowerCase();
    if (name === 'br') { text += '\n'; return; }
    const kind = name === 'strong' || name === 'b' ? 'bold' : name === 'em' || name === 'i' ? 'italic' : null;
    if (!kind) return;
    if (!tag[1]) { if (depth[kind]++ === 0) start[kind] = text.length; }
    else if (depth[kind] > 0 && --depth[kind] === 0) ranges[kind].push([start[kind], text.length]);
  });
  // Touching ranges (e.g. <strong><em>a </em></strong><strong>b</strong>) become one phrase.
  const phrases = list => {
    const merged = [];
    list.sort((a, b) => a[0] - b[0]).forEach(([a, b]) => {
      const last = merged[merged.length - 1];
      if (last && !text.slice(last[1], a).trim()) last[1] = Math.max(last[1], b);
      else merged.push([a, b]);
    });
    return [...new Set(merged.map(([a, b]) => text.slice(a, b).trim()).filter(Boolean))];
  };
  return { text, bold: phrases(ranges.bold), italic: phrases(ranges.italic) };
}
function normalizeEntry(entry) {
  if (typeof entry === 'string') return parseRichText(entry);
  if (entry && typeof entry === 'object' && typeof entry.text === 'string') {
    const parsed = parseRichText(entry.text);
    const list = value => (Array.isArray(value) ? value.filter(v => typeof v === 'string') : []);
    return { text: parsed.text, bold: [...new Set([...parsed.bold, ...list(entry.bold)])], italic: [...new Set([...parsed.italic, ...list(entry.italic)])] };
  }
  return null;
}
const sameWords = (a, b) => String(a).replace(/\s+/g, ' ').trim() === String(b).replace(/\s+/g, ' ').trim();

// --- Text elements ------------------------------------------------
function getTextRoot(component) {
  const root = component.getElement();
  if (!root) return null;
  const searchRoot = root.querySelector('.text-container.text-host') || root;
  const container = searchRoot.querySelector('.cml-dom-content') || searchRoot;
  // A text with several paragraphs in Ceros: search all of them.
  const blocks = container.querySelectorAll('h1, h2, h3, h4, h5, h6, p');
  if (blocks.length === 1) return blocks[0];
  return blocks.length ? container : (container === searchRoot ? null : container);
}
function getTextNodes(root) {
  if (!root) return [];
  const nodes = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) if (walker.currentNode.nodeValue.length) nodes.push(walker.currentNode);
  return nodes;
}
function captureMarks(component) {
  const found = { bold: [], italic: [] };
  const current = { bold: '', italic: '' };
  const flush = kind => { const p = current[kind].trim(); if (p) found[kind].push(p); current[kind] = ''; };
  getTextNodes(getTextRoot(component)).forEach(node => {
    const parent = node.parentElement;
    const style = window.getComputedStyle(parent);
    const isBold = style.fontWeight === 'bold' || Number(style.fontWeight) >= 600 || !!parent.closest('strong, b');
    const isItalic = style.fontStyle === 'italic' || !!parent.closest('em, i');
    if (isBold) current.bold += node.nodeValue; else flush('bold');
    if (isItalic) current.italic += node.nodeValue; else flush('italic');
  });
  flush('bold'); flush('italic');
  return { bold: [...new Set(found.bold)], italic: [...new Set(found.italic)] };
}
function captureEnglish() {
  contentKeys.forEach(locator => {
    const components = all(locator);
    const known = originalEnglish[locator] || [];
    // Captured once: on a later re-bind the page may already be translated.
    if (known.length >= components.length) return;
    originalEnglish[locator] = components.map((c, i) => known[i]
      || (isEmbed(c) ? { embed: true } : { text: c.text?.getText() ?? '', ...captureMarks(c) }));
  });
}
const originalOf = (locator, index) => originalEnglish[locator]?.[index] || originalEnglish[locator]?.[0] || null;

const MARK_CLASS = { bold: 'gallagher-sdk-bold', italic: 'gallagher-sdk-italic' };
function clearCustomMarks(component) {
  const root = getTextRoot(component);
  if (!root) return;
  root.querySelectorAll('.' + MARK_CLASS.bold + ', .' + MARK_CLASS.italic).forEach(el => {
    const parent = el.parentNode;
    if (!parent) return;
    while (el.firstChild) parent.insertBefore(el.firstChild, el);
    parent.removeChild(el);
    parent.normalize();
  });
}
function findPhraseRange(root, phrase) {
  const nodes = getTextNodes(root);
  let text = '';
  const positions = [];
  nodes.forEach(node => { for (let i = 0; i < node.nodeValue.length; i++) { text += node.nodeValue[i]; positions.push({ node, offset: i }); } });
  if (!text || !phrase) return null;
  let normalized = '';
  const indexes = [];
  let previousSpace = false;
  for (let i = 0; i < text.length; i++) {
    if (/\s/.test(text[i])) { if (!previousSpace) { normalized += ' '; indexes.push(i); } previousSpace = true; }
    else { normalized += text[i]; indexes.push(i); previousSpace = false; }
  }
  const target = phrase.replace(/\s+/g, ' ').trim();
  const start = normalized.indexOf(target);
  if (start === -1) return null;
  const first = positions[indexes[start]];
  const last = positions[indexes[start + target.length - 1]];
  if (!first || !last) return null;
  const range = document.createRange();
  range.setStart(first.node, first.offset);
  range.setEnd(last.node, last.offset + 1);
  return range;
}
function applyMarks(component, marks) {
  if (!marks.bold?.length && !marks.italic?.length) return true;
  const root = getTextRoot(component);
  if (!root) return false;
  clearCustomMarks(component);
  let success = true;
  ['bold', 'italic'].forEach(kind => (marks[kind] || []).forEach(phrase => {
    const range = findPhraseRange(root, phrase);
    if (!range) { success = false; return; }
    try {
      const span = document.createElement('span');
      span.className = MARK_CLASS[kind];
      if (kind === 'bold') { span.style.setProperty('font-weight', '700', 'important'); span.style.fontSynthesis = 'weight'; }
      else span.style.setProperty('font-style', 'italic', 'important');
      span.appendChild(range.extractContents());
      range.insertNode(span);
    } catch { success = false; }
  }));
  return success;
}

// --- Embeds (e.g. storybook-embed) ---------------------------------
// The dictionary value of an embed is its player URL. Ceros runs an embed inside an
// isolation iframe whose src is a data: URL with the embed code: only the src of the
// first iframe in that code is changed. Without a URL for the language, the Ceros
// embed is restored.
function isEmbed(component) { return component?.getElement?.()?.tagName === 'CML-EMBED'; }
function embedFrame(component) { return component.getElement()?.querySelector('iframe') || null; }
function decodeDataUrl(src) {
  const match = /^data:text\/html(?:;charset=[^;,]+)?;base64,(.*)$/is.exec(src || '');
  if (!match) return null;
  return new TextDecoder().decode(Uint8Array.from(atob(match[1]), ch => ch.charCodeAt(0)));
}
function encodeDataUrl(html) {
  let binary = '';
  new TextEncoder().encode(html).forEach(byte => { binary += String.fromCharCode(byte); });
  return 'data:text/html;base64,' + btoa(binary);
}
function embedSource(original, url) {
  if (!url) return original;
  if (/^https?:/i.test(original)) return url;      // the embed iframe is the player itself
  const html = decodeDataUrl(original);
  if (html === null) return null;
  const safe = url.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  const updated = html.replace(/(<iframe\b[^>]*?\bsrc=)(["'])[^"']*\2/i, `$1"${safe}"`);
  return updated === html && !html.includes(safe) ? null : encodeDataUrl(updated);
}
function applyEmbed(component, url) {
  const el = component.getElement();
  const frame = embedFrame(component);
  if (!el || !frame) return;
  if (el.dataset.g100EmbedOriginal === undefined) el.dataset.g100EmbedOriginal = frame.getAttribute('src') || '';
  const wanted = embedSource(el.dataset.g100EmbedOriginal, url);
  if (wanted === null) { warn('Embed: player not found in the embed code of', component.getElement()?.getAttribute('cml-locator')); return; }
  el.dataset.g100EmbedWanted = wanted;
  if (frame.getAttribute('src') !== wanted) frame.setAttribute('src', wanted);
}
function bindEmbeds(signal) {
  contentKeys.forEach(locator => all(locator).filter(isEmbed).forEach(component => {
    const el = component.getElement();
    // If Ceros renders the embed again, put the language's player back.
    const observer = new MutationObserver(() => {
      const frame = embedFrame(component);
      const wanted = el.dataset.g100EmbedWanted;
      if (frame && wanted && frame.getAttribute('src') !== wanted) frame.setAttribute('src', wanted);
    });
    observer.observe(el, { subtree: true, childList: true, attributes: true, attributeFilter: ['src'] });
    signal.addEventListener('abort', () => observer.disconnect());
  }));
}

// --- Entries per language ------------------------------------------
function entryFor(locator, dictKey, logical) {
  const overrides = region?.overrides || {};
  const override = overrides[logical]?.[locator] ?? overrides[dictKey]?.[locator];
  if (override !== undefined) return normalizeEntry(override);
  const entry = normalizeEntry(translations[dictKey]?.[locator]);
  if (dictKey !== 'en') return entry;
  // English variant (en-gb): only the texts that differ from English.
  const variant = englishVariant(logical);
  const own = variant ? normalizeEntry(translations[variant][locator]) : null;
  if (!own) return entry;
  // Without its own formatting, it keeps the English bold/italic phrases still in the text.
  const base = entry || originalOf(locator, 0) || {};
  const keep = list => (list || []).filter(phrase => own.text.includes(phrase));
  if (!own.bold.length) own.bold = keep(base.bold);
  if (!own.italic.length) own.italic = keep(base.italic);
  return own;
}

function updatePreLine(locators) {
  // Translated texts with line breaks (\n, <br>) keep them.
  const anyEl = all('hero-section')[0];
  if (!anyEl) return;
  const host = styleHost(rootOf(anyEl));
  let style = host.querySelector('#g100-preline-style');
  if (!style) { style = document.createElement('style'); style.id = 'g100-preline-style'; host.appendChild(style); }
  style.textContent = locators.length
    ? locators.map(l => `[cml-locator~="${l}"] .text-host :is(p, div)`).join(',') + '{white-space:pre-line}'
    : '';
}

// Text written for each element of a locator: in English, an element whose Ceros text has the
// same words keeps its own line breaks (desktop and mobile versions may differ).
function textFor(entry, dictKey, original) {
  return dictKey === 'en' && original?.text !== undefined && sameWords(original.text, entry.text) ? original.text : entry.text;
}

function applyTranslations(dictKey, logical) {
  hiddenByEmpty.forEach(show);
  hiddenByEmpty.clear();
  const preLine = new Set();
  contentKeys.forEach(locator => {
    const components = all(locator);
    if (!components.length) return;
    const entry = entryFor(locator, dictKey, logical);
    components.forEach((c, i) => {
      if (isEmbed(c)) { applyEmbed(c, /^https:\/\//i.test(entry?.text || '') ? entry.text.trim() : null); return; }
      if (!c.text) return;
      const original = originalOf(locator, i);
      if (!entry) {
        // No text for this language: the Ceros content.
        log('No translation, keeping the Ceros text:', dictKey, locator);
        if (original && c.text.getText() !== original.text) c.text.setText(original.text);
        return;
      }
      if (entry.text === '') { hide(c); hiddenByEmpty.add(c); return; }
      const text = textFor(entry, dictKey, original);
      if (c.text.getText() !== text) c.text.setText(text);
      if (text.includes('\n')) preLine.add(locator);
    });
  });
  updatePreLine([...preLine]);
}

async function applyFormatting(dictKey, logical, version) {
  await sleep(CONFIG.BOLD_RENDER_DELAY);
  for (let attempt = 0; attempt < CONFIG.BOLD_RETRIES; attempt++) {
    if (version !== formattingVersion) return;
    let failures = 0;
    contentKeys.forEach(locator => {
      const entry = entryFor(locator, dictKey, logical);
      all(locator).forEach((component, index) => {
        if (isEmbed(component)) return;
        const marks = entry || originalOf(locator, index) || {};
        if (!applyMarks(component, marks)) failures++;
      });
    });
    if (!failures) return;
    if (attempt < CONFIG.BOLD_RETRIES - 1) await sleep(CONFIG.BOLD_RETRY_DELAY);
  }
  warn('Some bold/italic phrases were not found for', logical);
}

function updateLanguageSelector(selectorCode, logical = selectorCode) {
  const selected = LANGUAGES[selectorCode] || LANGUAGES.en;
  // Regional variant using another general translation (fr-ch → fr-be): no country, "FR | Français".
  const sameCountry = logical === selectorCode || logical.split('-')[1] === selectorCode.split('-')[1];
  const label = sameCountry ? selected.label : selected.label.replace(/\s*\([^)]*\)\s*$/, '');
  all('language-label').forEach(c => c.text?.setText(label));
  all('language-label-mobile').forEach(c => c.text?.setText(selected.mobileLabel));
  Object.entries(LANGUAGES).forEach(([code, def]) => {
    all(def.locator).forEach(component => {
      if (!component.states) return;
      try {
        if (code === selectorCode) {
          if (component.states.list().includes('Selected')) component.states.activate('Selected');
        } else {
          const current = component.states.current();
          if (current) component.states.deactivate(current);
        }
      } catch (error) { warn('Selector: state', def.locator, error); }
    });
  });
}

function isRendered(component) {
  try { if (component.visibility.isHidden()) return false; } catch { return false; }
  const v = visual(component);
  return !!v && getComputedStyle(v).display !== 'none';
}

// --- Language switch -----------------------------------------

async function setLanguage(logical, { initial = false } = {}) {
  const dictKey = contentLanguage(logical);
  if (dictKey !== 'en' && !translations[dictKey]) { warn('Language not available:', logical); return false; }
  const version = ++formattingVersion;
  try {
    // Let the loading screen (shown on the click) render before translating.
    if (!initial) await nextFrames();
    contentKeys.forEach(l => all(l).forEach(clearCustomMarks));
    if (!(initial && dictKey === 'en' && !englishVariant(logical))) applyTranslations(dictKey, logical);
    currentLanguage = logical;
    updateLanguageSelector(selectorLanguage(logical), logical);
    if (region) { updateFooterLabels(); scheduleDividerFix(); }
    const bold = applyFormatting(dictKey, logical, version);
    if (!initial) await bold;
    log('Language:', logical, '→ texts', dictKey);
    return true;
  } catch (error) {
    warn('Error switching language:', error);
    return false;
  } finally {
    // The loading screen is not hidden here: Ceros animates it and hides it.
    if (!initial) isChangingLanguage = false;
  }
}
// Two frames (at most 100 ms: frames stop in a background tab).
function nextFrames() {
  return Promise.race([
    new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    sleep(100),
  ]);
}

// Every click on a language button shows the loading screen; its animation and when it
// disappears are set in Ceros.
function onLanguageClick(selectorCode) {
  all('loading-screen').forEach(show);
  if (isChangingLanguage) return;
  // If the button is the region's "general" language, use the regional variant (ES in Peru → es-pe).
  const logical = selectorLanguage(region?.defaultLanguage) === selectorCode && region ? region.defaultLanguage : selectorCode;
  if (logical === currentLanguage) return;
  isChangingLanguage = true;
  setLanguage(logical).then(ok => { if (!ok) isChangingLanguage = false; });
}

// ==========================================================
// 7b. OPEN THE PAGE AT A SECTION (#timeline)
// ==========================================================

function anchorFromHash() {
  const name = decodeURIComponent(location.hash.slice(1)).trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(SECTION_ANCHORS, name) ? name : null;
}
function anchorElement(name) {
  for (const locator of SECTION_ANCHORS[name]) {
    for (const component of all(locator)) {
      const box = visual(component);
      if (box && box.getBoundingClientRect().height > 0) return box;
    }
  }
  return null;
}
// Height of a fixed or sticky header of the host page (ajg.com) covering the top of the window.
function hostHeaderHeight() {
  let bottom = 0;
  for (const el of document.elementsFromPoint(window.innerWidth / 2, 2)) {
    if (container.contains(el)) continue;
    for (let n = el; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
      const position = getComputedStyle(n).position;
      if (position === 'fixed' || position === 'sticky') { bottom = Math.max(bottom, n.getBoundingClientRect().bottom); break; }
    }
  }
  return Math.min(bottom, window.innerHeight / 3);
}
// The element that scrolls the section into view: the Ceros canvas when it scrolls itself,
// otherwise the page.
function scrollerOf(target) {
  for (let n = target.parentElement || target.getRootNode().host; n; n = n.parentElement || n.getRootNode().host) {
    if (n === document.body || n === document.documentElement) break;
    if (/(auto|scroll)/.test(getComputedStyle(n).overflowY) && n.scrollHeight > n.clientHeight) return n;
  }
  return null;
}
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

let anchorCleanup = null;
// Scrolls to the section: animated (unless the visitor prefers reduced motion), after `delay` ms.
// The visitor scrolling, touching or pressing a key stops it.
function goToAnchor(name, { delay = 0, animate = true } = {}) {
  anchorCleanup?.();
  const timers = new Set();
  let frame = 0;
  let resize = null;
  const events = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
  const stop = () => anchorCleanup?.();
  anchorCleanup = () => {
    timers.forEach(clearTimeout);
    cancelAnimationFrame(frame);
    resize?.disconnect();
    events.forEach(type => window.removeEventListener(type, stop, { capture: true }));
    anchorCleanup = null;
  };
  events.forEach(type => window.addEventListener(type, stop, { capture: true, passive: true }));
  const later = (fn, ms) => timers.add(setTimeout(fn, ms));

  const run = () => {
    const target = anchorElement(name);
    if (!target) { warn('Section not found for #' + name + ':', SECTION_ANCHORS[name].join(', ')); stop(); return; }
    const scroller = scrollerOf(target);
    const header = () => Math.round(hostHeaderHeight());
    const getPos = () => (scroller ? scroller.scrollTop : window.scrollY);
    const setPos = y => (scroller ? (scroller.scrollTop = y) : window.scrollTo(0, y));
    // Where the section's top sits right below the host header. Measured on every frame, so
    // content above that changes size does not throw the scroll off.
    const destination = () => {
      const top = target.getBoundingClientRect().top;
      const viewTop = scroller ? Math.max(scroller.getBoundingClientRect().top, header()) : header();
      return getPos() + top - viewTop;
    };
    const land = () => {
      target.style.scrollMarginTop = header() + 'px';
      target.scrollIntoView({ block: 'start', behavior: 'instant' });
    };
    // Once there, keep the section in place for a moment while the page above it settles.
    const settle = () => {
      land();
      resize = new ResizeObserver(land);
      resize.observe(scroller?.firstElementChild || scroller || container);
      later(stop, ANCHOR_SETTLE_TIME);
    };
    if (!animate || reducedMotion.matches || document.hidden) { settle(); return; }
    const from = getPos();
    const started = performance.now();
    const step = now => {
      const t = Math.min(1, (now - started) / ANCHOR_DURATION);
      setPos(from + (destination() - from) * easeInOut(t));
      if (t < 1) frame = requestAnimationFrame(step);
      else settle();
    };
    frame = requestAnimationFrame(step);
  };
  if (delay > 0) later(run, delay); else run();
}

// ==========================================================
// 8. CONNECT, BIND AND RE-BIND
// ==========================================================

let bindController = null;
let revealTimer = null;
let hiddenForInitial = false;

function hideUntilReady() {
  if (!container || hiddenForInitial) return;
  hiddenForInitial = true;
  container.style.visibility = 'hidden';
  revealTimer = setTimeout(() => reveal('timeout'), CONFIG.REVEAL_TIMEOUT);
}
function reveal(reason) {
  clearTimeout(revealTimer);
  if (!hiddenForInitial || container.style.visibility !== 'hidden') return;
  container.style.visibility = '';
  log('Visible:', reason);
}

async function bindPage() {
  bindController?.abort();
  bindController = new AbortController();
  const { signal } = bindController;

  bindHeights();
  try { bindTimeline(signal); } catch (error) { warn('Timeline:', error); }
  try { bindDropdown(signal); } catch (error) { warn('Dropdown:', error); }

  captureEnglish();
  bindEmbeds(signal);
  all('loading-screen').forEach(hide);
  bindClicks(rootOf(all('hero-section')[0]), signal);

  Object.entries(LANGUAGES).forEach(([code, def]) => {
    all(def.locator).forEach(component => {
      const off = component.on('component.click', () => onLanguageClick(code));
      signal.addEventListener('abort', () => { try { off(); } catch {} });
    });
  });

  if (region) {
    try { applyClosingCta(); } catch (error) { warn('Closing button:', error); }
    try { applyLogoLinks(); } catch (error) { warn('Logo:', error); }
    try { applyFooter(signal); } catch (error) { warn('Footer:', error); }
    try { applySocial(); } catch (error) { warn('Social links:', error); }
  }
  isChangingLanguage = false;
  await setLanguage(currentLanguage, { initial: true });
  reveal('ready');
  const anchor = anchorFromHash();
  if (anchor) goToAnchor(anchor, { delay: ANCHOR_DELAY });
}

async function connectAndBind() {
  experience = await connect(container, { timeout: CONFIG.CONNECT_TIMEOUT });
  log('Connected to Ceros');
  await bindPage();
}

async function init() {
  if (!container) { console.error('[Gallagher 100] Ceros Flex Inline container not found.'); return; }

  const [regionsResult, translationsResult] = await Promise.allSettled([getJSON(CONFIG.REGIONS_URL), getJSON(CONFIG.TRANSLATIONS_URL)]);
  if (regionsResult.status === 'fulfilled' && regionsResult.value.regions) regionsData = regionsResult.value;
  else warn('Could not load regions.json; using the global region.', regionsResult.reason || '');
  if (translationsResult.status === 'fulfilled') {
    translations = Object.fromEntries(Object.entries(translationsResult.value).filter(([, v]) => v && typeof v === 'object' && !Array.isArray(v)));
  } else warn('Could not load translations.json; the page stays in English.', translationsResult.reason || '');
  collectContentKeys();

  let source;
  [regionId, source] = resolveRegion();
  region = regionsData.regions?.[regionId] || null;
  currentLanguage = region?.defaultLanguage || 'en';
  log('Region:', regionId, `(${source})`, '— language:', currentLanguage);

  // Hide only when translating on load (avoids a flash of English).
  if (contentLanguage(currentLanguage) !== 'en' || englishVariant(currentLanguage)) hideUntilReady();

  try {
    await connectAndBind();
  } catch (error) {
    console.error('[Gallagher 100] Could not connect to Ceros:', error);
    reveal('error');
  }

  window.addEventListener('hashchange', () => {
    const anchor = anchorFromHash();
    if (anchor) goToAnchor(anchor);
  });

  let queue = Promise.resolve();
  window.addEventListener('flex.page.change', () => {
    log('Ceros page change: re-binding');
    queue = queue.catch(() => {}).then(connectAndBind);
  });

  window.g100 = {
    version: VERSION,
    get region() { return regionId; },
    get language() { return currentLanguage; },
    setLanguage: code => setLanguage(code),
  };
  window.dispatchEvent(new CustomEvent('g100:ready', { detail: { region: regionId, language: currentLanguage } }));
}

init();
