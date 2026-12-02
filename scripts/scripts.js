import {
  loadHeader,
  decorateIcons,
  decorateSections,
  decorateBlocks,
  decorateTemplateAndTheme,
  waitForFirstImage,
  loadSection,
  loadSections,
  loadCSS,
  buildBlock,
  decorateBlock,
  loadBlock,
} from './aem.js';
import { prepareCarouselImages } from './carousel-images.js';
import { sitePath } from './site-paths.js';

if (window.trustedTypes && window.trustedTypes.createPolicy) {
  const innerTT = window.trustedTypes.createPolicy('tt-inner', {
    createHTML: (s) => s, // avoid stack overflow
  });

  window.trustedTypes.createPolicy('default', {
    createHTML: (input, type, sink) => {
      let processedInput = input;
      if (/srcdoc\s*=/i.test(processedInput)) {
        const doc = new DOMParser().parseFromString(innerTT.createHTML(processedInput), 'text/html');
        doc.querySelectorAll('iframe[srcdoc]').forEach((el) => el.removeAttribute('srcdoc'));
        processedInput = doc.body.innerHTML;
      }
      if (sink.includes('createContextualFragment') || sink.includes('Document write')) {
        const doc = new DOMParser().parseFromString(innerTT.createHTML(processedInput), 'text/html');
        doc.querySelectorAll('script').forEach((el) => el.remove());
        processedInput = doc.body.innerHTML;
      }
      return processedInput;
    },
    createScriptURL: (input) => input,
    createScript: (input) => input,
  });
}

/**
 * load fonts.css and set a session storage flag
 */
async function loadFonts() {
  try {
    await loadCSS(`${window.hlx.codeBasePath}/styles/fonts.css`);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Font stylesheet loading failed', error);
    return;
  }
  try {
    if (!window.location.hostname.includes('localhost')) sessionStorage.setItem('fonts-loaded', 'true');
  } catch (e) {
    // do nothing
  }
}

/**
 * Turns `/widgets/...` links into widget blocks.
 * @param {Element} main The container element
 */
function buildWidgetAutoBlocks(main) {
  const widgetLinks = [...main.querySelectorAll('a[href*="/widgets/"]')];
  widgetLinks.forEach((link) => {
    if (link.closest('.widget')) return;
    const newLink = link.cloneNode(true);
    const widgetBlock = buildBlock('widget', { elems: [newLink] });
    const p = link.closest('p');
    if (
      p
      && p.querySelectorAll('a').length === 1
      && p.querySelector('a') === link
      && p.textContent.trim() === link.textContent.trim()
    ) {
      p.replaceWith(widgetBlock);
    } else {
      link.replaceWith(widgetBlock);
    }
  });
}

/**
 * Builds all synthetic blocks in a container element.
 * @param {Element} main The container element
 */
function buildAutoBlocks(main) {
  try {
    if (/\/product-details(?:\.html)?\/?$/.test(window.location.pathname)) {
      main.querySelectorAll('.products').forEach((block) => {
        block.classList.replace('products', 'product-details');
      });
    }

    // product pages render their own breadcrumb, so drop the authored one (it has no block code)
    if (main === document.querySelector('body > main') && /^\/products\/[^/]+\/[^/]+\/?$/.test(window.location.pathname)) {
      main.querySelectorAll('.breadcrumb').forEach((crumb) => crumb.remove());
    }

    // /category/{men|women|unisex|bestsellers} pages are authored with a breadcrumb only; show their perfumes
    if (
      main === document.querySelector('body > main')
      && /^\/category\/(?:men|women|unisex|bestsellers)\/?$/i.test(window.location.pathname)
      && !main.querySelector('.products')
    ) {
      main.querySelectorAll('.breadcrumb').forEach((crumb) => crumb.remove());
      const section = document.createElement('div');
      section.append(buildBlock('products', ''));
      main.replaceChildren(section);
    }

    // the home page shows the catalog from the query index below the collection intro
    if (main === document.querySelector('body > main') && window.location.pathname === '/' && !main.querySelector('.products')) {
      const section = document.createElement('div');
      section.append(buildBlock('products', ''));
      const intro = [...main.children].find((child) => /our perfume collection/i
        .test(child.querySelector('h1, h2')?.textContent || ''));
      if (intro) intro.after(section);
      else main.append(section);
    }

    // auto load `*/fragments/*` references
    const fragments = [...main.querySelectorAll('a[href*="/fragments/"]')].filter((f) => !f.closest('.fragment'));
    if (fragments.length > 0) {
      // eslint-disable-next-line import/no-cycle
      import('../blocks/fragment/fragment.js').then(({ loadFragment }) => {
        fragments.forEach(async (fragment) => {
          try {
            const { pathname } = new URL(fragment.href);
            const frag = await loadFragment(pathname);
            fragment.parentElement.replaceWith(...frag.children);
          } catch (error) {
            // eslint-disable-next-line no-console
            console.error('Fragment loading failed', error);
          }
        });
      });
    }
    buildWidgetAutoBlocks(main);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Auto Blocking failed', error);
  }
}

function preloadLikelyLcpImage(main) {
  if (document.head.querySelector('link[data-lcp-preload="true"]')) return;
  const image = main.querySelector('.carousel img, img');
  if (!image) return;
  const preload = document.createElement('link');
  preload.rel = 'preload';
  preload.as = 'image';
  preload.dataset.lcpPreload = 'true';
  preload.fetchPriority = 'high';

  const source = image.closest('picture')?.querySelector('source[srcset]');
  const srcSet = source?.getAttribute('srcset') || image.getAttribute('srcset');
  const sizes = source?.getAttribute('sizes') || image.getAttribute('sizes');
  if (srcSet) {
    preload.setAttribute('imagesrcset', srcSet);
    if (sizes) preload.setAttribute('imagesizes', sizes);
  } else {
    const src = image.currentSrc || image.src;
    if (!src) return;
    preload.href = src;
  }

  document.head.append(preload);
}

/**
 * Decorates formatted links to style them as buttons.
 * @param {HTMLElement} main The main container element
 */
function decorateButtons(main) {
  main.querySelectorAll('p a[href]').forEach((a) => {
    a.title = a.title || a.textContent;
    const p = a.closest('p');
    const text = a.textContent.trim();

    // quick structural checks
    if (a.querySelector('img') || p.textContent.trim() !== text) return;

    // skip URL display links
    try {
      if (new URL(a.href).href === new URL(text, window.location).href) return;
    } catch { /* continue */ }

    // require authored formatting for buttonization
    const strong = a.closest('strong');
    const em = a.closest('em');
    if (!strong && !em) return;

    p.className = 'button-wrapper';
    a.className = 'button';
    if (strong && em) { // high-impact call-to-action
      a.classList.add('accent');
      const outer = strong.contains(em) ? strong : em;
      outer.replaceWith(a);
    } else if (strong) {
      a.classList.add('primary');
      strong.replaceWith(a);
    } else {
      a.classList.add('secondary');
      em.replaceWith(a);
    }
  });
}

/**
 * Decorates the main element.
 * @param {Element} main The main element
 */
// eslint-disable-next-line import/prefer-default-export
export function decorateMain(main) {
  main.querySelectorAll('.essence-footer').forEach((block) => {
    block.classList.replace('essence-footer', 'footer');
  });
  decorateIcons(main);
  buildAutoBlocks(main);
  decorateSections(main);
  decorateBlocks(main);
  decorateButtons(main);
}

/**
 * Loads everything needed to get to LCP.
 * @param {Element} doc The container element
 */
async function loadEager(doc) {
  document.documentElement.lang = 'en';
  decorateTemplateAndTheme();
  const main = doc.querySelector('main');
  const listingAlias = /^\/product-listing(?:\.html)?\/?$/i.test(window.location.pathname);
  if (listingAlias) {
    const target = new URL(sitePath('/products'), window.location.origin);
    target.search = window.location.search;
    target.hash = window.location.hash;
    window.location.replace(`${target.pathname}${target.search}${target.hash}`);
    return;
  }
  // /products has no authored page: render the catalog on the 404 shell instead
  if (main && window.isErrorPage && /^\/(?:product-listing|category(?:\/(?:men|women|unisex|bestsellers))?|products(?:\/(?:men|women|unisex|bestsellers))?)(?:\.html)?\/?$/i.test(window.location.pathname)) {
    const section = document.createElement('div');
    section.append(buildBlock('products', ''));
    main.className = '';
    main.replaceChildren(section);
    document.title = 'Shop all perfumes | Essence Luxe';
    window.isErrorPage = false;
  }
  if (main) {
    const authoredFooter = main.querySelector(':scope > div > .essence-footer, :scope > div > .footer');
    const footer = doc.querySelector('body > footer');
    if (authoredFooter && footer) {
      const section = authoredFooter.parentElement;
      authoredFooter.classList.replace('essence-footer', 'footer');
      footer.append(authoredFooter);
      if (!section.children.length && !section.textContent.trim()) section.remove();
    }
    prepareCarouselImages(main);
    preloadLikelyLcpImage(main);
    const firstImage = main.querySelector('img');
    if (firstImage) {
      firstImage.fetchPriority = 'high';
      firstImage.decoding = 'async';
      firstImage.loading = 'eager';
    }
    decorateMain(main);
    document.body.classList.add('appear');
    loadHeader(doc.querySelector('body > header'));
    const firstSection = main.querySelector('.section');
    if (firstSection) await loadSection(firstSection, waitForFirstImage);
  }

  try {
    /* if desktop (proxy for fast connection) or fonts already loaded, load fonts.css */
    if (window.innerWidth >= 900 || sessionStorage.getItem('fonts-loaded')) {
      loadFonts();
    }
  } catch (e) {
    // do nothing
  }
}

/**
 * Loads everything that doesn't need to be delayed.
 * @param {Element} doc The container element
 */
async function loadLazy(doc) {
  const main = doc.querySelector('main');
  await loadSections(main);

  const { hash } = window.location;
  const element = hash ? doc.getElementById(hash.substring(1)) : false;
  if (hash && element) element.scrollIntoView();

  const footer = doc.querySelector('body > footer');
  const footerBlock = footer.querySelector(':scope > .essence-footer, :scope > .footer')
    || buildBlock('footer', '');
  footerBlock.classList.replace('essence-footer', 'footer');
  if (!footerBlock.parentElement) footer.append(footerBlock);
  decorateBlock(footerBlock);
  loadBlock(footerBlock);

  loadCSS(`${window.hlx.codeBasePath}/styles/lazy-styles.css`);
  loadFonts();
}

/**
 * Loads everything that happens a lot later,
 * without impacting the user experience.
 */
function loadDelayed() {
  window.setTimeout(() => {
    import('./consent-check.js');
  }, 3000);
  // load anything that can be postponed to the latest here
}

function scheduleNonCriticalWork(callback) {
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(callback, { timeout: 1200 });
    return;
  }
  window.setTimeout(callback, 1);
}

async function loadPage() {
  await loadEager(document);
  scheduleNonCriticalWork(() => {
    loadLazy(document)
      .then(loadDelayed)
      .catch((error) => {
        // eslint-disable-next-line no-console
        console.error('Lazy loading failed', error);
      });
  });
}

loadPage();
