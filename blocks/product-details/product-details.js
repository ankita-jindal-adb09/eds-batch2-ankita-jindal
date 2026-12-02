import {
  createAddToCartButton, createProductBreadcrumbs, createWishlistButton, renderProductImage,
} from '../../scripts/products-data.js';
import { findProductBySlug, getProductKeyFromUrl } from '../../scripts/query.js';
import { sitePath } from '../../scripts/site-paths.js';

const LISTING_URL = sitePath('/products');
const HOME_URL = sitePath('/');

function createBackLink() {
  const link = document.createElement('a');
  link.className = 'product-details-back';
  link.href = LISTING_URL;
  if (document.referrer) {
    const referrer = new URL(document.referrer);
    const listingPath = new URL(LISTING_URL, window.location.origin).pathname;
    if (referrer.origin === window.location.origin
      && [listingPath, `${listingPath}/`, `${listingPath}.html`].includes(referrer.pathname)) {
      link.href = `${referrer.pathname}${referrer.search}${referrer.hash}`;
    }
  }
  link.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m10 6-6 6 6 6M4 12h16"/></svg>';
  const label = document.createElement('span');
  label.textContent = 'Back to products';
  link.append(label);
  return link;
}

function createTextSection(title, text) {
  if (typeof text !== 'string' || !text.trim()) return null;
  const section = document.createElement('section');
  section.className = 'product-details-section';
  const heading = document.createElement('h3');
  heading.textContent = title;
  const description = document.createElement('p');
  description.className = 'product-details-description';
  description.textContent = text.trim();
  section.append(heading, description);
  return section;
}

function createSpecifications(product) {
  const fields = [
    ['Product ID', product.id],
    ['Category', product.category],
    ['For', product.gender],
    ['Size', product.sizes.join(', ')],
  ].filter(([, value]) => value);
  if (!fields.length) return null;
  const section = document.createElement('section');
  section.className = 'product-details-section';
  const heading = document.createElement('h3');
  heading.textContent = 'Product details';
  const list = document.createElement('dl');
  list.className = 'product-details-specifications';
  fields.forEach(([label, content]) => {
    const row = document.createElement('div');
    const term = document.createElement('dt');
    term.textContent = label;
    const value = document.createElement('dd');
    value.textContent = content;
    row.append(term, value);
    list.append(row);
  });
  section.append(heading, list);
  return section;
}

function createPurchaseControls(product) {
  let quantity = 1;
  const controls = document.createElement('div');
  controls.className = 'product-details-purchase';

  const selector = document.createElement('div');
  selector.className = 'product-details-quantity';
  selector.setAttribute('role', 'group');
  selector.setAttribute('aria-label', 'Quantity');

  const decrease = document.createElement('button');
  decrease.type = 'button';
  decrease.textContent = '-';
  decrease.setAttribute('aria-label', 'Decrease quantity');

  const value = document.createElement('output');
  value.setAttribute('aria-label', 'Quantity');
  value.setAttribute('aria-live', 'polite');

  const increase = document.createElement('button');
  increase.type = 'button';
  increase.textContent = '+';
  increase.setAttribute('aria-label', 'Increase quantity');

  const updateQuantity = (change) => {
    quantity = Math.max(1, quantity + change);
    value.value = String(quantity);
    decrease.disabled = quantity === 1;
  };
  decrease.addEventListener('click', () => updateQuantity(-1));
  increase.addEventListener('click', () => updateQuantity(1));
  updateQuantity(0);

  const addButton = createAddToCartButton(product, () => quantity);
  addButton.addEventListener('click', () => {
    quantity = 1;
    updateQuantity(0);
  });

  const wishlistButton = createWishlistButton(product);

  selector.append(decrease, value, increase);
  controls.append(selector, addButton, wishlistButton);
  return controls;
}

function renderProduct(product) {
  const layout = document.createElement('div');
  layout.className = 'product-details-layout';

  const figure = document.createElement('div');
  figure.className = 'product-details-image';

  renderProductImage(figure, product, true, [
    { media: '(min-width: 900px)', width: '1200' }, { width: '750' },
  ]);

  const info = document.createElement('div');
  info.className = 'product-details-info';

  const category = document.createElement('p');
  category.className = 'product-category';
  category.textContent = product.category;

  const name = document.createElement('h2');
  name.className = 'product-details-name';
  name.textContent = product.name;

  const price = document.createElement('p');
  price.className = 'product-details-price';
  price.textContent = product.priceLabel;

  info.append(category, name);
  if (product.sizes.length) {
    const size = document.createElement('p');
    size.className = 'product-details-size';
    size.textContent = `Size: ${product.sizes.join(', ')}`;
    info.append(size);
  }
  info.append(price);

  const highlights = product.keywords;
  if (highlights.length) {
    const list = document.createElement('ul');
    list.className = 'product-details-highlights';
    list.setAttribute('aria-label', 'Product highlights');
    highlights.forEach((highlight) => {
      const item = document.createElement('li');
      item.textContent = highlight;
      list.append(item);
    });
    info.append(list);
  }

  info.append(createPurchaseControls(product));
  [
    createTextSection('About this fragrance', product.description),
    createSpecifications(product),
    createTextSection('Care instructions', product.careInstructions),
    createTextSection('Shipping & returns', product.shippingReturns),
  ].filter(Boolean).forEach((section) => info.append(section));
  info.append(createBackLink());
  layout.append(figure, info);
  return layout;
}

function renderNotFound() {
  const message = document.createElement('div');
  message.className = 'product-details-not-found';

  const text = document.createElement('p');
  text.textContent = 'Sorry, we could not find that product.';

  message.append(text, createBackLink());
  return message;
}

export default async function decorate(block) {
  const { collection, slug } = getProductKeyFromUrl();
  block.textContent = '';
  const breadcrumb = createProductBreadcrumbs([
    { label: 'Home', href: HOME_URL },
    { label: 'Perfumes', href: LISTING_URL },
    { label: 'Product details' },
  ]);
  block.append(breadcrumb);
  if (!slug) {
    block.append(renderNotFound());
    return;
  }

  try {
    const product = await findProductBySlug(slug, collection);
    if (product) breadcrumb.querySelector('.product-breadcrumb-current').textContent = product.name;
    block.append(product ? renderProduct(product) : renderNotFound());
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Product details loading failed', error);
    const message = document.createElement('p');
    message.setAttribute('role', 'alert');
    message.textContent = 'We could not load this perfume. Please refresh the page to try again.';
    block.append(message, createBackLink());
  }
}
