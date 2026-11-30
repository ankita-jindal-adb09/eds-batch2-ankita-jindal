import { prepareCarouselImages, loadCarouselImage } from '../../scripts/carousel-images.js';

function updateActiveSlide(slide) {
  const block = slide.closest('.carousel');
  const slideIndex = Number(slide.dataset.slideIndex);

  block.dataset.activeSlide = slideIndex;

  const {
    slides: allSlides,
    indicators,
  } = block;

  const activeImage = slide.querySelector('img');
  slide.querySelectorAll('img').forEach((image) => loadCarouselImage(image));
  if (slide.getAttribute('aria-hidden') === 'false') return;
  const warmNextImage = () => {
    if (allSlides.length <= 1) return;
    allSlides[(slideIndex + 1) % allSlides.length].querySelectorAll('img')
      .forEach((image) => loadCarouselImage(image, 'low'));
  };
  if (activeImage?.complete && activeImage.naturalWidth) warmNextImage();
  else activeImage?.addEventListener('load', warmNextImage, { once: true });

  allSlides.forEach((item, index) => {
    item.setAttribute('aria-hidden', index !== slideIndex);

    item.querySelectorAll('a').forEach((link) => {
      if (index !== slideIndex) {
        link.setAttribute('tabindex', '-1');
      } else {
        link.removeAttribute('tabindex');
      }
    });
  });

  indicators.forEach((button, index) => {
    if (index === slideIndex) {
      button.disabled = true;
      button.setAttribute('aria-current', 'true');
    } else {
      button.disabled = false;
      button.removeAttribute('aria-current');
    }
  });

  const bar = block.querySelector('.carousel-progress span');
  const autoplayReady = block.dataset.autoplayReady === 'true';

  bar?.getAnimations().forEach((animation) => {
    animation.currentTime = 0;
    if (autoplayReady) animation.play();
    else animation.pause();
  });
}

function showSlide(block, slideIndex = 0) {
  const {
    slides,
    slidesWrapper,
  } = block;

  if (!slides.length) {
    return;
  }

  let index = slideIndex;

  if (index < 0) {
    index = slides.length - 1;
  }

  if (index >= slides.length) {
    index = 0;
  }

  const activeSlide = slides[index];
  const left = index * slidesWrapper.clientWidth;

  updateActiveSlide(activeSlide);

  slidesWrapper.scrollTo({
    left,
    behavior: 'smooth',
  });
}

function bindEvents(block) {
  const { indicators, slides } = block;

  indicators.forEach((button) => {
    button.addEventListener('click', (event) => {
      const slideIndex = Number(
        event.currentTarget.parentElement.dataset.targetSlide,
      );

      showSlide(block, slideIndex);
    });
  });

  const prev = block.querySelector('.slide-prev');
  const next = block.querySelector('.slide-next');

  prev?.addEventListener('click', () => {
    showSlide(
      block,
      Number(block.dataset.activeSlide) - 1,
    );
  });

  next?.addEventListener('click', () => {
    showSlide(
      block,
      Number(block.dataset.activeSlide) + 1,
    );
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          updateActiveSlide(entry.target);
        }
      });
    },
    {
      threshold: 0.6,
    },
  );

  slides.forEach((slide) => {
    observer.observe(slide);
  });
}

function createSlide(row, slideIndex, carouselId) {
  const slide = document.createElement('li');

  row.querySelectorAll('img').forEach((image) => {
    image.decoding = 'async';

    if (slideIndex === 0) {
      image.fetchPriority = 'high';
      image.loading = 'eager';
    } else {
      image.fetchPriority = 'low';
      image.loading = 'lazy';
    }
  });

  slide.classList.add('carousel-slide');
  slide.dataset.slideIndex = slideIndex;
  slide.id = `carousel-${carouselId}-slide-${slideIndex}`;

  row.querySelectorAll(':scope > div').forEach((column, index) => {
    const isEmptyContent = (
      index > 0
      && !column.textContent.trim()
      && !column.querySelector('img, picture, video')
    );

    if (isEmptyContent) {
      return;
    }

    column.classList.add(
      `carousel-slide-${index === 0 ? 'image' : 'content'}`,
    );

    slide.append(column);
  });

  return slide;
}

let carouselId = 0;

export default function decorate(block) {
  prepareCarouselImages(block.parentElement);
  carouselId += 1;

  block.id = `carousel-${carouselId}`;

  const rows = [...block.querySelectorAll(':scope > div')];

  const isSingleSlide = rows.length <= 1;

  block.setAttribute('role', 'region');
  block.setAttribute('aria-roledescription', 'Carousel');

  const container = document.createElement('div');
  container.classList.add('carousel-slides-container');

  const slidesWrapper = document.createElement('ul');
  slidesWrapper.classList.add('carousel-slides');

  rows.forEach((row, index) => {
    slidesWrapper.append(
      createSlide(row, index, carouselId),
    );

    row.remove();
  });

  container.append(slidesWrapper);

  block.innerHTML = '';
  block.append(container);

  if (!isSingleSlide) {
    const indicatorsNav = document.createElement('nav');

    indicatorsNav.setAttribute(
      'aria-label',
      'Carousel slide controls',
    );

    const indicators = document.createElement('ol');

    indicators.className = 'carousel-slide-indicators';

    rows.forEach((_, index) => {
      const indicator = document.createElement('li');

      indicator.className = 'carousel-slide-indicator';
      indicator.dataset.targetSlide = index;

      indicator.innerHTML = `
        <button
          type="button"
          aria-label="Slide ${index + 1}">
        </button>
      `;

      indicators.append(indicator);
    });

    indicatorsNav.append(indicators);
    block.append(indicatorsNav);

    const navigation = document.createElement('div');

    navigation.className = 'carousel-navigation-buttons';

    navigation.innerHTML = `
      <button
        type="button"
        class="slide-prev"
        aria-label="Previous Slide">
      </button>

      <button
        type="button"
        class="slide-next"
        aria-label="Next Slide">
      </button>
    `;

    container.append(navigation);

    const progress = document.createElement('div');

    progress.className = 'carousel-progress';
    progress.innerHTML = '<span></span>';
    block.dataset.autoplayReady = 'false';

    progress.addEventListener('animationend', () => {
      if (block.dataset.autoplayReady !== 'true') return;
      showSlide(
        block,
        Number(block.dataset.activeSlide) + 1,
      );
    });

    container.append(progress);
  }

  block.slidesWrapper = slidesWrapper;

  block.slides = [
    ...block.querySelectorAll('.carousel-slide'),
  ];

  block.indicators = [
    ...block.querySelectorAll(
      '.carousel-slide-indicator button',
    ),
  ];

  block.dataset.activeSlide = 0;

  if (!isSingleSlide) {
    bindEvents(block);
  }

  const firstSlide = block.slides[0];

  if (firstSlide) {
    updateActiveSlide(firstSlide);
    if (!isSingleSlide) {
      const firstImage = firstSlide.querySelector('img');
      const startAutoplay = () => {
        window.setTimeout(() => {
          block.dataset.autoplayReady = 'true';
          updateActiveSlide(block.slides[Number(block.dataset.activeSlide)] || firstSlide);
        }, 2500);
      };
      if (firstImage?.complete && firstImage.naturalWidth) startAutoplay();
      else firstImage?.addEventListener('load', startAutoplay, { once: true });
    }
  }
}
