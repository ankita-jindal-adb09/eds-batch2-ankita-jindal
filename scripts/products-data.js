import { addToCart } from './cart.js';
import { createOptimizedPicture } from './aem.js';
import { fetchPageImage } from './query.js';

export function createProductPicture(
  src,
  alt,
  eager = false,
  breakpoints = [{ media: '(min-width: 900px)', width: '600' }, { width: '750' }],
) {
  const url = new URL(src, window.location.href);
  const isAEMImage = url.origin === window.location.origin
    || /\.aem\.(page|live)$/.test(url.hostname);
  const picture = isAEMImage
    ? createOptimizedPicture(src, alt, eager, breakpoints)
    : document.createElement('picture');
  if (!isAEMImage) {
    const image = document.createElement('img');
    image.src = src;
    image.alt = alt;
    image.loading = eager ? 'eager' : 'lazy';
    picture.append(image);
  }
  const image = picture.querySelector('img');
  image.width = 600;
  image.height = 800;
  image.decoding = 'async';
  if (eager) image.fetchPriority = 'high';
  return picture;
}

/**
 * Fills `figure` with the product image. The index image is tried first; if it fails to load
 * (e.g. a private content.da.live URL) the first image of the product page itself is used.
 */
export function renderProductImage(figure, product, eager = false, breakpoints = undefined) {
  figure.querySelector('picture')?.remove();
  figure.classList.remove('no-image');
  let fallbackTried = false;
  const show = (src) => {
    const picture = createProductPicture(src, product.name, eager, breakpoints);
    picture.querySelector('img').addEventListener('error', async () => {
      if (fallbackTried) {
        figure.classList.add('no-image');
        return;
      }
      fallbackTried = true;
      const pageImage = await fetchPageImage(product);
      if (pageImage && pageImage !== src) {
        picture.remove();
        show(pageImage);
      } else {
        figure.classList.add('no-image');
      }
    });
    figure.append(picture);
  };
  if (product.image) {
    show(product.image);
  } else {
    fallbackTried = true;
    fetchPageImage(product).then((pageImage) => {
      if (pageImage) show(pageImage);
      else figure.classList.add('no-image');
    });
  }
}

const breadcrumbIcon = (paths) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${paths}</svg>`;

export function createProductBreadcrumbs(items) {
  const breadcrumb = document.createElement('nav');
  breadcrumb.className = 'product-breadcrumbs';
  breadcrumb.setAttribute('aria-label', 'Breadcrumb');
  const trail = document.createElement('ol');
  items.forEach(({ label, href }, index) => {
    const item = document.createElement('li');
    if (index) {
      const separator = document.createElement('span');
      separator.className = 'product-breadcrumb-separator';
      separator.innerHTML = breadcrumbIcon('<path d="m9 5 7 7-7 7"/>');
      item.append(separator);
    }
    const content = document.createElement(href ? 'a' : 'span');
    if (href) {
      content.href = href;
      content.className = index ? 'product-breadcrumb-link' : 'product-home';
    } else {
      content.className = 'product-breadcrumb-current';
      content.setAttribute('aria-current', 'page');
    }
    if (!index && href) {
      content.setAttribute('aria-label', label);
      content.title = 'Back to home';
      content.innerHTML = breadcrumbIcon('<path d="m3 10 9-7 9 7"/><path d="M5 9v12h5v-7h4v7h5V9"/>');
    } else {
      content.textContent = label;
    }
    item.append(content);
    trail.append(item);
  });
  breadcrumb.append(trail);
  return breadcrumb;
}

export function createCartItem(product) {
  return {
    id: product.id,
    name: product.name,
    price: product.price,
    image: product.image,
    url: product.url,
  };
}

export function createAddToCartButton(product, getQuantity = () => 1) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'product-add-to-cart';
  button.textContent = 'Add to cart';
  button.addEventListener('click', () => {
    addToCart(createCartItem(product), getQuantity());
    button.textContent = 'Added \u2713';
    setTimeout(() => { button.textContent = 'Add to cart'; }, 1500);
  });
  return button;
}
