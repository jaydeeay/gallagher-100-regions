/*
============================================================
GALLAGHER 100 YEARS — HOST SCRIPT (Sitecore + Ceros Flex Inline)
============================================================
Replaces the previous scripts (full height, timeline, language
dropdown scroll, translations and regional configuration) with a
SINGLE Ceros connection, and adds:
  - Region: initial language, closing button link, meta-footer
    links, Cookie Policy and social links, from regions.json.
  - The whole page replays its animations on every language
    change, as on first load.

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

const VERSION = '1.1.0';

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
  LOADING_TIME: 1200,            // loading screen when switching language
  BOLD_RENDER_DELAY: 150,
  BOLD_RETRIES: 6,
  BOLD_RETRY_DELAY: 100,
  MAX_FOOTER_SLOTS: 20,
};

// Full height (formerly script 1)
const FULL_HEIGHT_SECTIONS = [
  { locator: 'hero-section', minHeight: 400, preserveContentHeight: false },
  { locator: 'timeline-section', minHeight: 824, preserveContentHeight: true },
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
  totalSlides: 50,
  cardWidth: 280,
  cardGap: 48,
  snapDelay: 60,
  snapLockDuration: 250,
  navigationDuration: 700,
  dotAnimationDuration: 250,
};
const DECADES = [
  { decade: '1920s', firstCard: 0 }, { decade: '1930s', firstCard: 2 },
  { decade: '1940s', firstCard: 4 }, { decade: '1950s', firstCard: 6 },
  { decade: '1960s', firstCard: 8 }, { decade: '1970s', firstCard: 12 },
  { decade: '1980s', firstCard: 17 }, { decade: '1990s', firstCard: 22 },
  { decade: '2000s', firstCard: 27 }, { decade: '2010s', firstCard: 32 },
  { decade: '2020s', firstCard: 41 },
];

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
const CONTENT_LOCATORS = [
  'hero-heading-1', 'hero-heading-2', 'hero-heading-3',
  'intro-heading', 'intro-body-1', 'intro-body-2', 'intro-body-3',
  'timeline-heading', 'timeline-body', 'timeline-1927', 'timeline-1928',
  'storybook-heading', 'storybook-body-1', 'storybook-body-2', 'storybook-button',
  'pillars-title-1', 'pillars-body-1', 'pillars-title-2', 'pillars-body-2',
  'pillars-title-3', 'pillars-body-3',
  'closing-heading', 'closing-body', 'closing-body-2', 'closing-button',
];
// Always keep the Ceros text (their translations are intentionally empty).
const KEEP_BASE_LOCATORS = new Set(['timeline-1927', 'timeline-1928']);

// cml-id fallback for the currently published experience (no footer/CTA/social locators).
// If the experience has the locators footer-link-N, footer-divider-N, closing-cta,
// footer-social-*, those are used and this is ignored.
const FALLBACK_IDS = {
  footerSlots: [
    { group: 'pEr8Jdrx', divider: 'DwIO9Swy' },
    { group: 'GCcjdSxZ', divider: 'SojHzkqM' },
    { group: 'qOvUd042', divider: 'G3qiL7NR' },
    { group: 'w80cVhb4', divider: 'k68gQ0lF' },
    { group: 'vsTZr0Ez', divider: null },
  ],
  closingGroup: 'abBxhvFD',
  socialHeading: 'HVDRZQrD',
  socialGroup: 'WdxqGDB7',
  social: { facebook: 'GNEdjCpm', instagram: 'tRozqO5V', youtube: 'gB7KTIaq', x: 'flSnpHrM', linkedin: 'teDjR5ul' },
};
const SOCIAL_NETWORKS = ['facebook', 'instagram', 'linkedin', 'x', 'youtube'];

// Fallback region if regions.json fails to load (US / global).
const FALLBACK_REGIONS = {
  defaultRegion: 'us',
  languageFallbacks: { 'fr-ch': 'fr-be' },
  cookiePolicy: { url: 'https://policy.cookiereports.com/7ec1a71b-en-gb.html', labels: { en: 'Cookie Policy' } },
  regions: {
    us: {
      path: '/100/', defaultLanguage: 'en-us', closingUrl: 'https://www.ajg.com/home/',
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
function byId(cmlId) {
  if (!experience || !cmlId) return null;
  try {
    const found = experience.findById(cmlId);
    const one = typeof found?.first === 'function' ? found.first() : found;
    return one && one.getElement?.() ? one : null;
  } catch { return null; }
}
function visual(component) {
  const el = component?.getElement?.();
  if (!el) return null;
  return el.querySelector(':scope > .cml-visual') || el.querySelector('.cml-visual') || el;
}
// If a locator sits on the text instead of its group, go up to the group.
function groupOf(component) {
  const el = component?.getElement?.();
  if (!el) return null;
  if (el.tagName !== 'CML-TEXT') return component;
  const group = el.parentElement?.closest('cml-group');
  return (group && byId(group.getAttribute('cml-id'))) || component;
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

function bindTimeline(signal) {
  const C = TIMELINE;
  const SLIDE_STEP = C.cardWidth + C.cardGap;
  const DECADE_NAMES = DECADES.map(item => item.decade);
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
  if (decadeLabels.size !== DECADES.length) warn('Timeline: expected 11 decade labels, found', decadeLabels.size);

  let activeDecade = null;
  let snapTimer = null, snapLockTimer = null, navigationTimer = null;
  let isTouching = false, isSnapping = false, isNavigating = false;
  signal.addEventListener('abort', () => { clearTimeout(snapTimer); clearTimeout(snapLockTimer); clearTimeout(navigationTimer); });

  const getMaxScroll = el => Math.max(0, el.scrollWidth - el.clientWidth);
  const getCurrentCard = () => clamp(Math.round(timeline.scrollLeft / SLIDE_STEP), 0, C.totalSlides - 1);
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
    if (decade === '1920s') target = 0;
    if (decade === '2020s') target = maxScroll;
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
    const target = clamp(getCurrentCard() * SLIDE_STEP, 0, getMaxScroll(timeline));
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
    timeline.scrollTo({ left: clamp(entry.firstCard * SLIDE_STEP, 0, getMaxScroll(timeline)), behavior: scrollBehavior() });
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
  log('Timeline ready:', decadeLabels.size, 'decades');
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
  const el = component?.getElement?.();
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
      group: groupOf(link),
      text: all('footer-text-' + n)[0] || null,
      divider: groupOf(all('footer-divider-' + n)[0]),
    });
  }
  if (!slots.length) {
    return FALLBACK_IDS.footerSlots
      .map(s => ({ group: byId(s.group), text: null, divider: byId(s.divider) }))
      .filter(s => s.group);
  }
  // Dividers without a locator: the element right after the link in the row, if it is not another link.
  const linkElements = new Set(slots.map(s => s.group?.getElement()));
  slots.forEach((slot, i) => {
    if (slot.divider || i === slots.length - 1) return;
    const next = slot.group?.getElement()?.nextElementSibling;
    if (next && next.tagName.startsWith('CML-') && !linkElements.has(next)) slot.divider = byId(next.getAttribute('cml-id'));
  });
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

function footerLabel(link) {
  const labels = link.labels || {};
  const lang = currentLanguage;
  const sameFamily = lang.split('-')[0] === region.defaultLanguage.split('-')[0];
  return labels[lang] ?? labels[contentLanguage(lang)]
    ?? (sameFamily ? labels[region.defaultLanguage] : undefined)
    ?? labels.en ?? Object.values(labels)[0] ?? '';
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
  if (anchor.getAttribute('href') !== link.url) anchor.setAttribute('href', link.url);
  anchor.target = link.newTab ? '_blank' : '_self';
  if (link.newTab) anchor.rel = 'noopener'; else anchor.removeAttribute('rel');
  if (link.type === 'cookie-policy') { anchor.dataset.g100Cookie = link.url; anchor.classList.add(COOKIE_CLASS); }
  else { delete anchor.dataset.g100Cookie; anchor.classList.remove(COOKIE_CLASS); }
  anchor.removeAttribute('aria-label');
  setAnchorText(anchor, footerLabel(link));
}
function updateFooterLabels() { footerSlots.forEach(writeSlot); }

function fixDividerWraps() {
  // Hide the divider left at the end of a line when the row wraps (mobile/tablet).
  const used = [...footerSlots.filter(s => s.link), ...(footerFixed ? [footerFixed] : [])];
  used.forEach(s => { const v = visual(s.divider); if (v) v.style.removeProperty('display'); });
  for (let i = 0; i < used.length - 1; i++) {
    const a = visual(used[i].group)?.getBoundingClientRect();
    const b = visual(used[i + 1].group)?.getBoundingClientRect();
    const v = visual(used[i].divider);
    if (a && b && v && b.top > a.top + 2) v.style.setProperty('display', 'none', 'important');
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
  // Personal Information"): left as it is in Ceros, but taken into account for the dividers.
  const fixedText = all('cookie-policy')[0];
  const fixed = fixedText ? groupOf(fixedText) : null;
  const fixedShown = !!fixed && isRendered(fixed);
  let fixedLabel = '';
  try { if (fixedShown) fixedLabel = sameText(fixedText.text?.getText() ?? fixedText.getElement()?.querySelector('a')?.textContent); } catch {}
  // Region links to CookieReports (e.g. "Do Not Sell or Share My Personal Information") work the same way.
  // A region link with the same text as that Ceros element is skipped, so it is not shown twice.
  const regionLinks = (region.footer || [])
    .filter(link => !fixedLabel || !Object.values(link.labels || {}).some(label => sameText(label) === fixedLabel))
    .map(link => isCookieReportsUrl(link.url) ? { ...link, type: 'cookie-policy', url: cookiePageUrl(link.url) } : link);
  const cookie = cookiePolicyLink();
  // The Cookie Policy takes the slot after the region links.
  const room = Math.max(slots.length - (cookie ? 1 : 0), 0);
  if (regionLinks.length > room) {
    warn(`Region "${regionId}" has ${regionLinks.length} footer links${cookie ? ' plus the Cookie Policy' : ''} `
      + `but the Ceros footer only has ${slots.length} slots (footer-link-1..${slots.length}); `
      + `not shown: ${regionLinks.slice(room).map(l => l.id).join(', ')}. Add slots in Ceros to show them all.`);
  }
  const shown = regionLinks.slice(0, room);
  const links = cookie && slots.length ? [...shown, cookie] : shown;
  slots.forEach((slot, i) => { slot.link = links[i] || null; });
  footerSlots = slots;
  // A divider is shown when a visible item follows it in the row.
  const last = fixedShown ? footerSlots.length : footerSlots.reduce((at, slot, i) => (slot.link ? i : at), -1);
  footerSlots.forEach((slot, i) => {
    if (slot.link) { show(slot.group); writeSlot(slot); } else hide(slot.group);
    if (slot.divider) { if (slot.link && i < last) show(slot.divider); else hide(slot.divider); }
  });
  footerFixed = fixedShown ? { group: fixed, link: true, divider: null, fixed: true } : null;
  const used = footerSlots.filter(slot => slot.link).length;

  // If Ceros re-renders a footer text, re-apply it.
  footerObserver = new MutationObserver(() => footerSlots.forEach(s => {
    if (!s.link) return;
    if (groupNavigation(s)) { if (slotParagraph(s)?.textContent !== footerLabel(s.link)) writeSlot(s); return; }
    const a = slotAnchor(s);
    if (!a || a.getAttribute('href') !== s.link.url || a.textContent !== footerLabel(s.link)) writeSlot(s);
  }));
  footerSlots.forEach(s => { const el = s.group?.getElement(); if (el) footerObserver.observe(el, { childList: true, subtree: true }); });
  const row = visual(footerSlots[0]?.group)?.parentElement;
  if (row) { footerResize = new ResizeObserver(scheduleDividerFix); footerResize.observe(row); }
  signal.addEventListener('abort', () => { footerObserver?.disconnect(); footerResize?.disconnect(); });
  scheduleDividerFix();
  log('Footer:', used, 'of', footerSlots.length, 'slots used');
}

// --- Cookie Policy ------------------------------------------

// The Cookie Policy is the last footer link of every region (regions.json:
// "cookiePolicy", which a region can override or turn off with false). It takes
// the footer-link slot after the region links. Other footer links to
// policy.cookiereports.com are handled the same way.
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
  return {
    id: 'cookie-policy',
    type: 'cookie-policy',
    url: cookiePageUrl(url),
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

function applySocial() {
  const social = region.social || {};
  const heading = all('footer-social-heading')[0] || byId(FALLBACK_IDS.socialHeading);
  const group = all('footer-social')[0] || byId(FALLBACK_IDS.socialGroup);
  const available = SOCIAL_NETWORKS.filter(net => social[net]);
  if (!available.length) { hide(heading); hide(group); return; }
  show(heading); show(group);
  SOCIAL_NETWORKS.forEach(net => {
    const icon = groupOf(all('footer-social-' + net)[0]) || byId(FALLBACK_IDS.social[net]);
    if (!icon) return;
    if (social[net]) {
      show(icon);
      applyComponentLink(icon, social[net], true);
      icon.getElement()?.setAttribute('aria-label', net === 'x' ? 'X' : net[0].toUpperCase() + net.slice(1));
    } else hide(icon);
  });
}

// --- Closing button ------------------------------------------

function applyClosingCta() {
  const cta = all('closing-cta')[0] || all('closing-homepage-button')[0]
    || groupOf(all('closing-button')[0]) || byId(FALLBACK_IDS.closingGroup);
  if (cta && region.closingUrl) applyComponentLink(cta, region.closingUrl, false);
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
let originalEnglish = {};
let isChangingLanguage = false;
let formattingVersion = 0;
const hiddenByEmpty = new Set();

function normalizeEntry(entry) {
  if (typeof entry === 'string') return { text: entry, bold: [] };
  if (entry && typeof entry === 'object' && typeof entry.text === 'string') {
    return { text: entry.text, bold: Array.isArray(entry.bold) ? entry.bold.filter(v => typeof v === 'string') : [] };
  }
  return null;
}

function getTextRoot(component) {
  const root = component.getElement();
  if (!root) return null;
  const searchRoot = root.querySelector('.text-container.text-host') || root;
  const content = searchRoot.querySelector('.cml-dom-content');
  if (content) return content.querySelector('h1, h2, h3, h4, h5, h6, p') || content;
  return searchRoot.querySelector('h1, h2, h3, h4, h5, h6, p');
}
function getTextNodes(root) {
  if (!root) return [];
  const nodes = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) if (walker.currentNode.nodeValue.length) nodes.push(walker.currentNode);
  return nodes;
}
function captureEnglishBold(component) {
  const phrases = [];
  let current = '';
  const flush = () => { const p = current.trim(); if (p) phrases.push(p); current = ''; };
  getTextNodes(getTextRoot(component)).forEach(node => {
    const parent = node.parentElement;
    const weight = window.getComputedStyle(parent).fontWeight;
    if (weight === 'bold' || Number(weight) >= 600 || parent.closest('strong, b')) current += node.nodeValue;
    else flush();
  });
  flush();
  return [...new Set(phrases)];
}
function captureEnglish() {
  originalEnglish = {};
  CONTENT_LOCATORS.forEach(locator => {
    originalEnglish[locator] = all(locator).map(c => ({ text: c.text?.getText() ?? '', bold: captureEnglishBold(c) }));
  });
}

function clearCustomBold(component) {
  const root = getTextRoot(component);
  if (!root) return;
  root.querySelectorAll('.gallagher-sdk-bold').forEach(el => {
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
function applyBoldToComponent(component, phrases) {
  if (!phrases?.length) return true;
  const root = getTextRoot(component);
  if (!root) return false;
  clearCustomBold(component);
  let success = true;
  phrases.forEach(phrase => {
    const range = findPhraseRange(root, phrase);
    if (!range) { success = false; return; }
    try {
      const span = document.createElement('span');
      span.className = 'gallagher-sdk-bold';
      span.style.setProperty('font-weight', '700', 'important');
      span.style.fontSynthesis = 'weight';
      span.appendChild(range.extractContents());
      range.insertNode(span);
    } catch { success = false; }
  });
  return success;
}

function entryFor(locator, dictKey, logical) {
  const overrides = region?.overrides || {};
  const override = overrides[logical]?.[locator] ?? overrides[dictKey]?.[locator];
  if (override !== undefined) return normalizeEntry(override);
  if (dictKey === 'en') {
    const variant = englishVariant(logical);
    const entry = variant ? normalizeEntry(translations[variant][locator]) : null;
    // Without its own "bold", it keeps the Ceros bold phrases that are still in the text.
    if (entry && !entry.bold.length) {
      entry.bold = (originalEnglish[locator]?.[0]?.bold || []).filter(phrase => entry.text.includes(phrase));
    }
    return entry;
  }
  return normalizeEntry(translations[dictKey]?.[locator]);
}

function updatePreLine(locators) {
  // Translated texts with \n\n (pillars) are shown as paragraphs.
  const anyEl = all('hero-section')[0];
  if (!anyEl) return;
  const host = styleHost(rootOf(anyEl));
  let style = host.querySelector('#g100-preline-style');
  if (!style) { style = document.createElement('style'); style.id = 'g100-preline-style'; host.appendChild(style); }
  style.textContent = locators.length
    ? locators.map(l => `[cml-locator~="${l}"] .text-host :is(p, div)`).join(',') + '{white-space:pre-line}'
    : '';
}

function applyTranslations(dictKey, logical) {
  hiddenByEmpty.forEach(show);
  hiddenByEmpty.clear();
  const preLine = [];
  CONTENT_LOCATORS.forEach(locator => {
    if (KEEP_BASE_LOCATORS.has(locator)) return;
    const components = all(locator);
    const entry = entryFor(locator, dictKey, logical);
    if (!entry) {
      // English, or this text has no translation: original Ceros content.
      if (dictKey !== 'en') log('No translation, keeping English:', dictKey, locator);
      components.forEach((c, i) => {
        const original = originalEnglish[locator]?.[i] || originalEnglish[locator]?.[0];
        if (original && c.text && c.text.getText() !== original.text) c.text.setText(original.text);
      });
      return;
    }
    if (entry.text === '') { components.forEach(c => { hide(c); hiddenByEmpty.add(c); }); return; }
    components.forEach(c => c.text?.setText(entry.text));
    if (entry.text.includes('\n')) preLine.push(locator);
  });
  updatePreLine(preLine);
}

async function applyBoldFormatting(dictKey, logical, version) {
  await sleep(CONFIG.BOLD_RENDER_DELAY);
  for (let attempt = 0; attempt < CONFIG.BOLD_RETRIES; attempt++) {
    if (version !== formattingVersion) return;
    let failures = 0;
    CONTENT_LOCATORS.forEach(locator => {
      if (KEEP_BASE_LOCATORS.has(locator)) return;
      const entry = entryFor(locator, dictKey, logical);
      all(locator).forEach((component, index) => {
        const phrases = entry
          ? entry.bold
          : (originalEnglish[locator]?.[index] || originalEnglish[locator]?.[0])?.bold || [];
        if (phrases.length && !applyBoldToComponent(component, phrases)) failures++;
      });
    });
    if (!failures) return;
    if (attempt < CONFIG.BOLD_RETRIES - 1) await sleep(CONFIG.BOLD_RETRY_DELAY);
  }
  warn('Some bold phrases were not found for', logical);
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

// --- Page animation replay ("like a reload") ---------------

// Ceros starts a component's "on view" interactions (entrance animations,
// state transitions, delayed show) when it comes into view, and starts them
// again when the component is hidden and shown. To replay the whole page on a
// language change, behind the loading screen the script:
//   - puts the targets of "on view" state transitions back in their initial
//     state, without a transition (e.g. the hero "100" zoom, the pillars);
//   - hides the targets of "on view" delayed shows (e.g. the "100" video);
//   - hides every component that has "on view" interactions.
// When the loading screen goes away it shows those components again, so Ceros
// replays everything as on first load: what is in view animates at once, the
// rest when the visitor scrolls to it. The interactions are read from the
// Ceros markup, so no component ids are needed.
// Left alone: the loading screen, the language dropdown and the decades bar
// (driven by this script). In the timelines (mobile strip and desktop
// carousel) the slides themselves are left alone, so the strip keeps its
// layout and position; the content inside each slide is replayed.
const REPLAY_EXCLUDE = ['loading-screen', 'expand-languages', 'decades-scroll', 'decades-labels', 'decades-dot', 'decade-label'];
const REPLAY_KEEP_SLIDES = ['swipe-area', 'slides-strip'];
let replay = null;

function experienceRoot() {
  const anchor = all('hero-section')[0] || all('loading-screen')[0];
  return anchor ? rootOf(anchor) : null;
}
function viewInteractions(root) {
  const triggers = new Map(); // component id -> list of { kind, targets }
  const carousels = new Set(); // Ceros carousels: their slides must keep their layout
  const add = (id, entry) => { if (!triggers.has(id)) triggers.set(id, []); triggers.get(id).push(entry); };
  root.querySelectorAll('script[type="application/cml-interactions+json"]').forEach(script => {
    let data;
    try { data = JSON.parse(script.textContent); } catch { return; }
    (data?.interactions || []).forEach(it => {
      if (it.action === 'carousel') { carousels.add(it.props?.['target-id'] || data.component); return; }
      if (it.on !== 'view' || !data.component) return;
      if (it.action === 'animation') add(data.component, { kind: 'animation', targets: [] });
      else if (it.action === 'show-hide') {
        add(data.component, {
          kind: it.props?.modifier === 'show' ? 'show' : 'other',
          targets: String(it.props?.['target-ids'] || '').split(/[\s,]+/).filter(Boolean),
        });
      }
    });
  });
  root.querySelectorAll('cml-interaction[on="view"][action="transition-object-state"]').forEach(el => {
    const owner = el.closest('cml-defs')?.getAttribute('cml-id')?.split(':')[0];
    const target = el.getAttribute('target');
    if (owner && target) add(owner, { kind: 'state', targets: [target] });
  });
  // A state target driven by several triggers is an indicator (e.g. the
  // desktop decades bar follows the timeline slide in view), not an intro.
  const stateOwners = new Map();
  triggers.forEach((list, id) => list.forEach(it => {
    if (it.kind === 'state') it.targets.forEach(t => stateOwners.set(t, (stateOwners.get(t) || 0) + 1));
  }));
  const indicators = new Set([...stateOwners].filter(([, n]) => n > 1).map(([t]) => t));
  return { triggers, carousels, indicators };
}
function isRendered(component) {
  try { if (component.visibility.isHidden()) return false; } catch { return false; }
  const v = visual(component);
  return !!v && getComputedStyle(v).display !== 'none';
}
function resetPageAnimations() {
  const root = experienceRoot();
  if (!root) return;
  if (replay) playPageAnimations(); // a replay still pending: finish it first
  const { triggers: interactions, carousels, indicators } = viewInteractions(root);
  const elements = list => list.map(c => c?.getElement?.()).filter(Boolean);
  const excluded = elements(REPLAY_EXCLUDE.flatMap(l => all(l)));
  const slideHosts = elements([...REPLAY_KEEP_SLIDES.flatMap(l => all(l)), ...[...carousels].map(byId)]);
  const isSlide = el => slideHosts.some(host => host === el || el.parentElement?.closest('[cml-id]') === host);
  const usable = id => {
    if (indicators.has(id)) return null;
    const component = byId(id);
    const el = component?.getElement();
    return el && !isSlide(el) && !excluded.some(x => x === el || x.contains(el)) ? component : null;
  };
  const triggers = new Map(); // id -> { component, shows: [ids] }
  const stateTargets = new Set();
  interactions.forEach((list, id) => {
    const component = usable(id);
    if (!component || !isRendered(component)) return;
    // Skip triggers that drive excluded components or swap content ("show-hide-others").
    if (!list.every(it => it.kind !== 'other' && it.targets.every(usable))) return;
    triggers.set(id, { component, shows: list.filter(it => it.kind === 'show').flatMap(it => it.targets) });
    list.forEach(it => { if (it.kind === 'state') it.targets.forEach(t => stateTargets.add(t)); });
  });
  // Delayed-show targets are hidden too; Ceros shows them again when their
  // trigger comes back (chains included, e.g. a sequence of reveals).
  const showTargets = new Set();
  triggers.forEach(({ shows }) => shows.forEach(t => { if (byId(t) && isRendered(byId(t))) showTargets.add(t); }));

  // Hiding components shortens the page for a moment, and the browser's scroll
  // anchoring would then move the view: hold the scroll position until done.
  const scroller = root.getElementById?.('experience-canvas') || document.scrollingElement;
  replay = { scroller, scrollTop: scroller?.scrollTop || 0, windowY: window.scrollY, hidden: [], states: [] };
  if (scroller) scroller.style.overflowAnchor = 'none';
  stateTargets.forEach(id => {
    const component = byId(id);
    let current = null;
    try { current = component?.states?.current(); } catch {}
    const v = visual(component);
    if (!current || !v) return;
    v.style.setProperty('--cml-transition-duration', '0ms');
    v.style.setProperty('--cml-transition-delay', '0ms');
    try { component.states.deactivate(current); } catch {}
    void v.offsetWidth; // apply the initial state without animation
    replay.states.push(v);
  });
  const hideForReplay = (component, reshow) => {
    if (!component || replay.hidden.some(h => h.component === component)) return;
    replay.hidden.push({ component, reshow, override: component.getElement().visibilityOverride ?? null });
    hide(component);
  };
  showTargets.forEach(id => hideForReplay(byId(id), false));
  triggers.forEach(({ component }, id) => hideForReplay(component, !showTargets.has(id)));
}
function playPageAnimations() {
  const pending = replay;
  replay = null;
  if (!pending) return;
  pending.states.forEach(v => {
    v.style.removeProperty('--cml-transition-duration');
    v.style.removeProperty('--cml-transition-delay');
    void v.offsetWidth;
  });
  pending.hidden.filter(h => h.reshow).forEach(({ component, override }) => {
    show(component);
    // Give the visibility back to Ceros (breakpoint rules) if it had no override.
    if (override === null) { try { component.getElement().visibilityOverride = null; } catch {} }
  });
  // Ceros lays the shown components out on its next frames: restore the
  // scroll position until the layout is back, then give anchoring back.
  const restoreScroll = () => {
    const { scroller } = pending;
    if (scroller && scroller.scrollTop !== pending.scrollTop) scroller.scrollTop = pending.scrollTop;
    if (Math.abs(window.scrollY - pending.windowY) > 1) window.scrollTo({ top: pending.windowY, behavior: 'instant' });
  };
  restoreScroll();
  const until = performance.now() + 300;
  const hold = () => {
    if (performance.now() < until) { restoreScroll(); requestAnimationFrame(hold); return; }
    if (pending.scroller) pending.scroller.style.overflowAnchor = '';
  };
  requestAnimationFrame(hold);
}

// --- Language switch -----------------------------------------

async function setLanguage(logical, { initial = false } = {}) {
  const dictKey = contentLanguage(logical);
  if (dictKey !== 'en' && !translations[dictKey]) { warn('Language not available:', logical); return false; }
  const version = ++formattingVersion;
  if (!initial) all('loading-screen').forEach(show);
  const start = performance.now();
  try {
    if (!initial) { await sleep(50); resetPageAnimations(); }
    CONTENT_LOCATORS.forEach(l => all(l).forEach(clearCustomBold));
    if (!(initial && dictKey === 'en' && !englishVariant(logical))) applyTranslations(dictKey, logical);
    currentLanguage = logical;
    updateLanguageSelector(selectorLanguage(logical), logical);
    if (region) { updateFooterLabels(); scheduleDividerFix(); }
    const bold = applyBoldFormatting(dictKey, logical, version);
    if (!initial) {
      await bold;
      await sleep(Math.max(0, CONFIG.LOADING_TIME - (performance.now() - start)));
    }
    log('Language:', logical, '→ texts', dictKey);
    return true;
  } catch (error) {
    warn('Error switching language:', error);
    return false;
  } finally {
    if (!initial) {
      all('loading-screen').forEach(hide);
      playPageAnimations();
      isChangingLanguage = false;
    }
  }
}

function onLanguageClick(selectorCode) {
  if (isChangingLanguage) return;
  // If the button is the region's "general" language, use the regional variant (ES in Peru → es-pe).
  const logical = selectorLanguage(region?.defaultLanguage) === selectorCode && region ? region.defaultLanguage : selectorCode;
  if (logical === currentLanguage) return;
  isChangingLanguage = true;
  setLanguage(logical).then(ok => { if (!ok) isChangingLanguage = false; });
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
  // The intro animations may have run while hidden: replay them.
  resetPageAnimations();
  requestAnimationFrame(playPageAnimations);
}

async function bindPage() {
  bindController?.abort();
  bindController = new AbortController();
  const { signal } = bindController;

  bindHeights();
  try { bindTimeline(signal); } catch (error) { warn('Timeline:', error); }
  try { bindDropdown(signal); } catch (error) { warn('Dropdown:', error); }

  captureEnglish();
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
    try { applyFooter(signal); } catch (error) { warn('Footer:', error); }
    try { applySocial(); } catch (error) { warn('Social links:', error); }
  }
  isChangingLanguage = false;
  await setLanguage(currentLanguage, { initial: true });
  reveal('ready');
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
