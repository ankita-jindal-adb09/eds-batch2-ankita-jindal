import {
  createProductBreadcrumbs,
  createWishlistButton,
  renderProductImage,
} from '../../scripts/products-data.js';
import { getProducts, getProductsFromIndex } from '../../scripts/query.js';
import { sitePath } from '../../scripts/site-paths.js';

function createProductCard(product) {
  const item = document.createElement('li');
  item.className = 'product-item';

  const link = document.createElement('a');
  link.className = 'product-link';
  link.href = product.url;

  const figure = document.createElement('div');
  figure.className = 'product-image';
  renderProductImage(figure, product);

  const body = document.createElement('div');
  body.className = 'product-body';

  const category = document.createElement('p');
  category.className = 'product-category';
  category.textContent = product.category;

  const name = document.createElement('h3');
  name.className = 'product-name';
  name.textContent = product.name;

  const meta = document.createElement('div');
  meta.className = 'product-meta';

  const price = document.createElement('strong');
  price.className = 'product-price';
  price.textContent = product.priceLabel;

  meta.append(price);
  body.append(category, name, meta);
  link.append(figure, body);
  const shopNow = document.createElement('a');
  shopNow.className = 'product-shop-now';
  shopNow.href = link.href;
  shopNow.textContent = 'Shop now';
  item.append(link, createWishlistButton(product, { className: 'product-card-wishlist', iconOnly: true }), shopNow);

  return item;
}

const PREVIEW_COUNT = 4;
const LISTING_BATCH_SIZE = 24;
const BESTSELLERS_COUNT = 8;
const BESTSELLERS = '__bestsellers__';
const BESTSELLERS_PARAM = 'bestsellers';
const BESTSELLERS_LABEL = 'Bestsellers';
const HOMEPAGE_DEFAULT_CATEGORY = 'Women';
const GENDER_ORDER = ['Women', 'Men', 'Unisex'];
const CATEGORY_TITLES = {
  women: 'Women\u2019s Fragrances',
  men: 'Men\u2019s Fragrances',
  unisex: 'Unisex & Shared Scents',
  bestsellers: 'Bestsellers',
};
const CATEGORY_INDEX_PATHS = {
  women: '/women-index.json',
  men: '/men-index.json',
  unisex: '/unisex-index.json',
  bestsellers: '/bestsellers-index.json',
};

function getBestsellers(products) {
  return products.filter((product) => product.bestSelling).slice(0, BESTSELLERS_COUNT);
}

function parseCategoryParam(category) {
  const value = typeof category === 'string' ? category.trim() : '';
  return value.toLowerCase() === BESTSELLERS_PARAM ? BESTSELLERS : value;
}

function formatCategoryParam(category) {
  return category === BESTSELLERS ? BESTSELLERS_PARAM : category;
}

function getGenderCategoryUrl(category) {
  if (GENDER_ORDER.includes(category)) return sitePath(`/category/${category.toLowerCase()}`);
  if (category === BESTSELLERS || String(category).toLowerCase() === BESTSELLERS_PARAM) {
    return sitePath(`/category/${BESTSELLERS_PARAM}`);
  }
  return '';
}

function getCategoryKey(category) {
  if (!category) return '';
  if (category === BESTSELLERS) return BESTSELLERS;
  return String(category).trim().toLowerCase();
}

function getMappedCategoryIndex(category) {
  const key = getCategoryKey(category);
  const index = CATEGORY_INDEX_PATHS[key];
  if (!index) return '';
  return /^https?:\/\//i.test(index) ? index : sitePath(index);
}

const svg = (paths) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${paths}</svg>`;

// Stroke icons (inherit the pill text colour) keyed by filter value
const FILTER_ICONS = {
  '': svg('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M18.5 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>'),
  [BESTSELLERS]: svg('<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z"/>'),
  Floral: svg('<circle cx="12" cy="12" r="2.5"/><path d="M12 9.5C10.5 7 10.5 4.5 12 3c1.5 1.5 1.5 4 0 6.5zM14.5 12c2.5-1.5 5-1.5 6.5 0-1.5 1.5-4 1.5-6.5 0zM12 14.5c1.5 2.5 1.5 5 0 6.5-1.5-1.5-1.5-4 0-6.5zM9.5 12C7 13.500 4.500 13.500 3 12c1.500-1.500 4-1.500 6.500 0z"/>'),
  'Fresh & Citrus': svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.500v17M3.500 12h17M6 6l12 12M18 6L6 18"/>'),
  'Oud & Oriental': svg('<path d="M12 3c3 3.500 5 6 5 9.500a5 5 0 0 1-10 0C7 9 9 6.500 12 3z"/><path d="M12 12c1.500 1.500 2 2.500 2 3.500a2 2 0 0 1-4 0c0-1 .5-2 2-3.500z"/>'),
  Women: svg('<circle cx="12" cy="9" r="5"/><path d="M12 14v8M8.500 18.500h7"/>'),
  Men: svg('<circle cx="10" cy="14" r="5"/><path d="M13.500 10.500L20 4M14.500 4H20v5.500"/>'),
  Unisex: svg('<circle cx="9" cy="12" r="5.500"/><circle cx="15" cy="12" r="5.500"/>'),
};

function createFilterButton(label, value, onSelect, filterType = 'category') {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'product-filter';
  button.dataset[filterType] = value;
  if (FILTER_ICONS[value]) {
    const icon = document.createElement('span');
    icon.className = 'product-filter-icon';
    icon.dataset.icon = (value || 'all').replace(/[^a-z]/gi, '').toLowerCase();
    icon.innerHTML = FILTER_ICONS[value];
    button.append(icon);
  }
  const text = document.createElement('span');
  text.className = 'product-filter-label';
  text.textContent = label;
  button.append(text);
  button.addEventListener('click', () => onSelect(value));
  return button;
}

export default async function decorate(block) {
  const categoryPage = window.location.pathname.match(/^\/(?:category|products)\/(men|women|unisex|bestsellers)(?:\.html)?\/?$/i);
  const isCategoryPage = !!categoryPage;
  const categoryPageKey = isCategoryPage ? categoryPage[1].toLowerCase() : '';
  const isListing = isCategoryPage
    || /^\/(?:product-listing|category|products)(?:\.html)?\/?$/.test(window.location.pathname);
  const params = new URLSearchParams(window.location.search);
  const initialCategory = parseCategoryParam(params.get('category') || '');
  const initialCollection = params.get('collection') || '';
  const searchQuery = isListing ? (params.get('q') || '').trim().replace(/\s+/g, ' ') : '';
  const authoredIndexUrl = block.querySelector('a[href$=".json"]')?.href?.trim() || '';
  const mappedCategory = isCategoryPage ? categoryPageKey : initialCategory;
  const categoryIndexUrl = getMappedCategoryIndex(mappedCategory);
  const indexUrl = categoryIndexUrl || authoredIndexUrl;

  if (
    isListing
    && !isCategoryPage
    && !searchQuery
    && !initialCollection
    && getGenderCategoryUrl(initialCategory)
  ) {
    window.location.replace(getGenderCategoryUrl(initialCategory));
    return;
  }

  let products;
  try {
    products = indexUrl ? await getProductsFromIndex(indexUrl) : await getProducts();
    const bestsellersIndexIsLandingOnly = (
      mappedCategory === BESTSELLERS_PARAM
      && categoryIndexUrl
      && products.length === 1
      && products[0].collection === BESTSELLERS_PARAM
    );
    if (bestsellersIndexIsLandingOnly) {
      const catalog = await getProducts();
      products = getBestsellers(catalog);
    }
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Product catalog loading failed', { indexUrl, error });
    const message = document.createElement('p');
    message.setAttribute('role', 'alert');
    message.textContent = 'We could not load the perfumes. Please refresh the page to try again.';
    block.replaceChildren(message);
    return;
  }
  const genders = GENDER_ORDER.filter((gender) => products
    .some((product) => product.gender === gender));

  const filters = document.createElement('div');
  filters.className = 'product-filters';
  filters.setAttribute('role', 'group');
  filters.setAttribute('aria-label', 'Perfume filters');

  const heading = document.createElement('h2');

  const list = document.createElement('ul');
  list.className = 'product-list';
  const searchTerms = searchQuery.toLowerCase().split(' ').filter(Boolean);
  const searchableProducts = searchTerms.length ? products.filter((product) => {
    const text = [product.name, product.category, product.gender, ...product.keywords]
      .join(' ').toLowerCase();
    return searchTerms.every((term) => text.includes(term));
  }) : products;
  const emptyMessage = document.createElement('p');
  emptyMessage.className = 'product-no-results';
  emptyMessage.setAttribute('role', 'status');
  emptyMessage.textContent = 'No perfumes found. Try another search or change the filters.';
  const viewAll = document.createElement('a');
  viewAll.className = 'product-view-all';
  viewAll.textContent = 'View all products';
  let loadObserver;
  let breadcrumbCurrent;

  const pagination = document.createElement('div');
  pagination.className = 'product-pagination';
  pagination.hidden = true;
  const loadMore = document.createElement('button');
  loadMore.type = 'button';
  loadMore.className = 'product-load-more';
  loadMore.textContent = 'Load more perfumes';
  const progress = document.createElement('p');
  progress.className = 'product-progress';
  progress.setAttribute('role', 'status');
  pagination.append(loadMore, progress);

  const showProducts = (category, collection = '') => {
    const categoryRoute = getGenderCategoryUrl(category);
    if (isListing && !isCategoryPage && !collection && !searchQuery && categoryRoute) {
      window.location.href = categoryRoute;
      return;
    }
    loadObserver?.disconnect();
    loadObserver = null;
    loadMore.onclick = null;
    const collectionProducts = collection
      ? searchableProducts.filter((product) => product.collection === collection.toLowerCase())
      : searchableProducts;
    let items;
    if (category === BESTSELLERS) {
      items = categoryIndexUrl ? collectionProducts : getBestsellers(collectionProducts);
    } else {
      items = collectionProducts.filter((product) => !category
        || [product.category, product.gender].includes(category));
    }
    const categoryLabel = category === BESTSELLERS ? BESTSELLERS_LABEL : category;
    const filterLabel = [collection, categoryLabel].filter(Boolean).join(' - ');
    heading.textContent = searchQuery
      ? [`Search results for "${searchQuery}"`, filterLabel].filter(Boolean).join(' - ')
      : filterLabel || 'All perfumes';
    if (isCategoryPage) heading.textContent = CATEGORY_TITLES[categoryPageKey];
    if (breadcrumbCurrent) breadcrumbCurrent.textContent = heading.textContent;
    const isAllPerfumes = isListing && !category && !collection;
    let rendered = Math.min(items.length, isAllPerfumes ? LISTING_BATCH_SIZE : items.length);
    list.replaceChildren(...(isListing ? items.slice(0, rendered) : items.slice(0, PREVIEW_COUNT))
      .map(createProductCard));
    emptyMessage.hidden = items.length > 0;
    pagination.hidden = !isAllPerfumes;
    if (isAllPerfumes) {
      const updateProgress = () => {
        loadMore.hidden = rendered >= items.length;
        progress.textContent = `Showing ${rendered} of ${items.length} perfumes`;
      };
      const appendNextBatch = () => {
        const next = items.slice(rendered, rendered + LISTING_BATCH_SIZE);
        list.append(...next.map(createProductCard));
        rendered += next.length;
        updateProgress();
        if (rendered >= items.length) {
          loadObserver?.disconnect();
          loadObserver = null;
        } else if (loadObserver) {
          loadObserver.unobserve(loadMore);
          loadObserver.observe(loadMore);
        }
      };
      updateProgress();
      loadMore.onclick = appendNextBatch;
      if (rendered < items.length && 'IntersectionObserver' in window) {
        loadObserver = new IntersectionObserver((entries, observer) => {
          if (observer === loadObserver && entries.some((entry) => entry.isIntersecting)) {
            appendNextBatch();
          }
        }, { rootMargin: '200px 0px' });
        loadObserver.observe(loadMore);
      }
    }
    viewAll.href = (getGenderCategoryUrl(category) && !collection)
      ? getGenderCategoryUrl(category)
      : `${sitePath('/products')}?category=${encodeURIComponent(formatCategoryParam(category))}`;
    if (collection) viewAll.href += `&collection=${encodeURIComponent(collection)}`;
    viewAll.hidden = isListing || items.length <= PREVIEW_COUNT;
    if (isListing && !isCategoryPage) {
      const url = new URL(window.location.href);
      if (category) url.searchParams.set('category', formatCategoryParam(category));
      else url.searchParams.delete('category');
      if (collection) url.searchParams.set('collection', collection);
      else url.searchParams.delete('collection');
      if (searchQuery) url.searchParams.set('q', searchQuery);
      else url.searchParams.delete('q');
      window.history.replaceState(null, '', url);
    }
    filters.querySelectorAll('button').forEach((button) => {
      const selected = button.dataset.collection !== undefined
        ? button.dataset.collection === collection
        : !collection && button.dataset.category === category;
      button.setAttribute('aria-pressed', String(selected));
    });
  };

  if (!isCategoryPage) {
    filters.append(
      ...(isListing ? [createFilterButton('All perfumes', '', showProducts)] : []),
      ...genders.map((gender) => createFilterButton(gender, gender, showProducts)),
      createFilterButton(BESTSELLERS_LABEL, BESTSELLERS, showProducts),
    );
  }

  block.textContent = '';
  if (isListing) {
    block.classList.add('is-listing');
    const hero = document.createElement('div');
    hero.className = 'product-hero';
    const breadcrumb = createProductBreadcrumbs([
      { label: 'Home', href: sitePath('/') },
      ...(isCategoryPage ? [{ label: 'Perfumes', href: sitePath('/products') }] : []),
      { label: isCategoryPage ? CATEGORY_TITLES[categoryPageKey] : 'All perfumes' },
    ]);
    breadcrumbCurrent = breadcrumb.querySelector('.product-breadcrumb-current');
    const title = document.createElement('h1');
    title.textContent = searchQuery ? 'Search perfumes' : 'Shop all perfumes';
    const tagline = document.createElement('p');
    tagline.textContent = searchQuery
      ? 'Explore matching fragrances. Use the filters to refine your search.'
      : 'Discover iconic fragrances from the world\u2019s finest houses.';
    hero.append(title, tagline);
    block.append(breadcrumb);
    if (!isCategoryPage) block.append(hero);
  }
  block.append(filters, heading, list, emptyMessage, viewAll);
  if (isListing) block.append(pagination);
  if (isCategoryPage) {
    if (categoryPageKey === BESTSELLERS_PARAM) showProducts(BESTSELLERS, '');
    else showProducts('', categoryPageKey);
  } else {
    showProducts(
      isListing ? initialCategory : HOMEPAGE_DEFAULT_CATEGORY,
      isListing ? initialCollection : '',
    );
  }
}
