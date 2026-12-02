import { sitePath } from './site-paths.js';

const INDEX_PAGE_SIZE = 100;
const PRODUCTS_PREFIX = '/products/';
const GENDERS = { women: 'Women', men: 'Men', unisex: 'Unisex' };

let productIndexRequest;
let productsRequest;
const customIndexRequests = new Map();

function normalizeKey(key) {
  return key.trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
}

// Tolerates header differences such as "product-price", "Product Price" or "product_price".
export function getIndexValue(row, ...names) {
  if (!row || typeof row !== 'object') return '';
  const keys = new Set(names.map(normalizeKey));
  const key = Object.keys(row).find((field) => keys.has(normalizeKey(field)));
  return key ? row[key] : '';
}

const read = (row, ...names) => String(getIndexValue(row, ...names) || '').trim();
const splitList = (value) => [...new Set(value.split(/[,;|\n]/).map((item) => item.trim()).filter(Boolean))];

async function loadProductIndex() {
  const entries = [];
  let total = null;
  for (; ;) {
    const url = new URL(sitePath('/query-index.json'), window.location.origin);
    url.searchParams.set('offset', String(entries.length));
    url.searchParams.set('limit', String(INDEX_PAGE_SIZE));
    // eslint-disable-next-line no-await-in-loop
    const response = await fetch(url.href);
    if (!response.ok) throw new Error(`Query index request failed with status ${response.status}`);
    // eslint-disable-next-line no-await-in-loop
    const payload = await response.json();
    if (!payload || !Array.isArray(payload.data)) {
      throw new Error('The query index must contain a data array.');
    }
    entries.push(...payload.data);
    if (Number.isFinite(Number(payload.total))) total = Number(payload.total);
    const pageLimit = Number(payload.limit || INDEX_PAGE_SIZE);
    if (!payload.data.length
      || (total !== null && entries.length >= total)
      || (total === null && payload.data.length < pageLimit)) return entries;
  }
}

// The raw index is requested once per page load and shared by every caller.
export function fetchProductIndex() {
  if (!productIndexRequest) {
    productIndexRequest = loadProductIndex().catch((error) => {
      productIndexRequest = null;
      throw error;
    });
  }
  return productIndexRequest;
}

// Reads one index row (/products/{collection}/{slug}) into the product used by the blocks.
export function readIndexedProduct(row) {
  if (!row || typeof row !== 'object') return null;
  const path = read(row, 'path');
  const title = read(row, 'title');
  const segments = path.split('/').filter(Boolean);
  if (!path.startsWith(PRODUCTS_PREFIX) || segments.length !== 3 || !title) return null;

  const [, collection, slug] = segments;
  const productId = read(row, 'product-id', 'id');
  const priceLabel = read(row, 'product-price', 'price');
  const price = Number.parseFloat(priceLabel.replace(/[^\d.-]/g, ''));

  const images = Object.entries(row)
    .filter(([key]) => /^(?:images?|gallery|image(?:\s+(?:url|variation|variant))?(?:\s+\d+)?)$/.test(normalizeKey(key)))
    .flatMap(([, value]) => (Array.isArray(value) ? value : String(value || '').split(/[,\n;|]/)))
    .map((value) => String(value).trim())
    .filter(Boolean)
    .map((image) => {
      const url = new URL(image, window.location.origin);
      // content.da.live is private; the same file is served from the site once previewed
      if (url.hostname === 'content.da.live') {
        const [, , ...rest] = url.pathname.split('/').filter(Boolean);
        return new URL(`/${rest.join('/')}`, window.location.origin).href;
      }
      return url.href;
    });

  return {
    id: productId || `${collection}/${slug}`,
    productId,
    slug,
    collection,
    gender: GENDERS[collection] || '',
    path,
    url: sitePath(path),
    name: title.split('|')[0].trim() || slug,
    title,
    category: read(row, 'category') || `${GENDERS[collection] || ''}${GENDERS[collection] ? ' Fragrances' : ''}`.trim(),
    description: read(row, 'description'),
    price: Number.isFinite(price) ? price : 0,
    priceLabel,
    images,
    image: images[0] || '',
    sizes: splitList(read(row, 'product-size', 'size')),
    keywords: splitList(read(row, 'keywords')),
    features: Object.entries(row)
      .filter(([key]) => /^feature(?:\s*\d+)?$/.test(normalizeKey(key)))
      .map(([, value]) => String(value || '').trim())
      .filter(Boolean),
    careInstructions: read(row, 'care-instructions'),
    shippingReturns: read(row, 'shipping-returns'),
    bestSelling: read(row, 'best-selling', 'best-selling-product').toLowerCase() === 'yes',
    fields: row,
  };
}

export function readIndexedProducts(entries) {
  return entries.map(readIndexedProduct).filter(Boolean);
}

export function getProducts() {
  if (!productsRequest) {
    productsRequest = fetchProductIndex().then(readIndexedProducts).catch((error) => {
      productsRequest = null;
      throw error;
    });
  }
  return productsRequest;
}

export function getProductsFromIndex(indexUrl) {
  if (!indexUrl) return getProducts();
  const resolved = new URL(indexUrl, window.location.origin).href;
  if (!customIndexRequests.has(resolved)) {
    const request = fetch(resolved)
      .then((response) => {
        if (!response.ok) throw new Error(`Index request failed with status ${response.status}`);
        return response.json();
      })
      .then((payload) => {
        if (!payload || !Array.isArray(payload.data)) {
          throw new Error('The custom index must contain a data array.');
        }
        return readIndexedProducts(payload.data);
      })
      .catch((error) => {
        // eslint-disable-next-line no-console
        console.error('Category index request failed', { indexUrl: resolved, error });
        customIndexRequests.delete(resolved);
        throw error;
      });
    customIndexRequests.set(resolved, request);
  }
  return customIndexRequests.get(resolved);
}

const pageImageRequests = new Map();

/**
 * First usable image of the authored product page (served from the site's own media).
 * @returns {Promise<string>} absolute URL, or '' when the page has no published image
 */
export function fetchPageImage(product) {
  if (!product?.path || typeof product.path !== 'string') return Promise.resolve('');
  if (!pageImageRequests.has(product.path)) {
    const request = fetch(`${window.location.origin}${product.path}.plain.html`)
      .then((response) => (response.ok ? response.text() : ''))
      .then((html) => {
        const img = new DOMParser().parseFromString(html, 'text/html').querySelector('img');
        const src = img?.getAttribute('src') || '';
        if (!src || src.startsWith('about:')) return '';
        return new URL(src, `${window.location.origin}${product.path}`).href;
      })
      .catch(() => '');
    pageImageRequests.set(product.path, request);
  }
  return pageImageRequests.get(product.path);
}

/**
 * Find a product by slug. A slug is only unique within a collection
 * (/products/women/rose-aurelia vs /products/unisex/rose-aurelia),
 * so pass the collection (women, men, unisex) to get the exact product.
 * @returns {Promise<object|undefined>}
 */
export async function findProductBySlug(slug, collection) {
  if (!slug) return undefined;
  const wantedSlug = slug.toLowerCase();
  const wantedCollection = collection?.toLowerCase();
  const products = await getProducts();
  return products.find((product) => product.slug.toLowerCase() === wantedSlug
    && (!wantedCollection || product.collection.toLowerCase() === wantedCollection));
}

/**
 * Resolves { collection, slug } from /products/{collection}/{slug} (authored product pages),
 * falling back to /product-details?collection=women&slug=rose-aurelia.
 */
export function getProductKeyFromUrl(
  search = window.location.search,
  pathname = window.location.pathname,
) {
  const [root, collection, slug] = pathname.replace(/\.html$/, '').split('/').filter(Boolean);
  if (`/${root}/` === PRODUCTS_PREFIX && collection && slug) return { collection, slug };
  const params = new URLSearchParams(search);
  return { collection: params.get('collection'), slug: params.get('slug') };
}
