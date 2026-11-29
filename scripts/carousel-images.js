const deferredImages = new WeakMap();
const preparedImages = new WeakSet();
const IMAGE_WIDTHS = [480, 750, 1000, 1200, 1600];
const IMAGE_SIZES = '(min-width: 1264px) 1152px, (min-width: 900px) calc(100vw - 112px), (min-width: 600px) calc(100vw - 96px), calc(100vw - 56px)';

function optimizePicture(image) {
  const picture = image.closest('picture');
  if (!picture) return;
  const url = new URL(image.src, window.location.href);
  const sources = [...picture.querySelectorAll('source[srcset]')];
  // Keep external images and authored art direction unchanged.
  if (url.origin !== window.location.origin || !/\/media_[^/]+$/.test(url.pathname)
    || sources.some((source) => {
      const srcset = source.getAttribute('srcset').trim();
      if (/\s|,/.test(srcset)) return true;
      const sourceURL = new URL(srcset, window.location.href);
      return sourceURL.origin !== url.origin || sourceURL.pathname !== url.pathname;
    })) return;

  sources.forEach((source) => {
    const sourceURL = new URL(source.getAttribute('srcset'), window.location.href);
    source.setAttribute('srcset', IMAGE_WIDTHS.map((width) => {
      sourceURL.searchParams.set('width', width);
      return `${sourceURL.href} ${width}w`;
    }).join(', '));
    source.setAttribute('sizes', IMAGE_SIZES);
  });
}

export function prepareCarouselImages(main) {
  main.querySelectorAll('.carousel').forEach((block) => {
    [...block.children].forEach((row, index) => {
      row.querySelectorAll('img').forEach((image) => {
        if (preparedImages.has(image)) return;
        preparedImages.add(image);
        optimizePicture(image);
        image.decoding = 'async';
        image.fetchPriority = index === 0 ? 'high' : 'low';
        if (index === 0) return;

        const elements = [image, ...image.closest('picture')?.querySelectorAll('source') || []];
        const attributes = [];
        elements.forEach((element) => {
          ['src', 'srcset'].forEach((name) => {
            if (!element.hasAttribute(name)) return;
            attributes.push({ element, name, value: element.getAttribute(name) });
            element.removeAttribute(name);
          });
        });
        deferredImages.set(image, attributes);
      });
    });
  });
}

export function loadCarouselImage(image, priority = 'high') {
  if (!image) return;
  image.fetchPriority = priority;
  const attributes = deferredImages.get(image);
  if (attributes) {
    // Restore picture sources before the fallback to avoid duplicate requests.
    attributes.filter(({ element }) => element !== image)
      .forEach(({ element, name, value }) => element.setAttribute(name, value));
    attributes.filter(({ element }) => element === image)
      .forEach(({ element, name, value }) => element.setAttribute(name, value));
    deferredImages.delete(image);
  }
  image.loading = 'eager';
}
