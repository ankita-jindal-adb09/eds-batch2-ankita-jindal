import { getMetadata } from '../../scripts/aem.js';
import { sitePath } from '../../scripts/site-paths.js';
import { loadFragment } from '../fragment/fragment.js';

function decorateFooterContent(fragment) {
  fragment.querySelectorAll('.default-content-wrapper').forEach((wrapper) => {
    const content = [...wrapper.children];
    if (!content.every((node) => node.matches('p, h2, h3'))) return;
    if (!content.some((node) => /^(contact us|copyright\b|©)/i.test(node.textContent.trim()))) return;

    let group = document.createElement('div');
    group.className = 'footer-brand';

    content.forEach((node, index) => {
      const text = node.textContent.trim();
      const isContact = /^contact us$/i.test(text);
      const isLegal = /^(copyright\b|©)/i.test(text);
      if (isContact || isLegal) {
        group = document.createElement('div');
        group.className = isContact ? 'footer-contact' : 'footer-legal';
      }
      if (!group.parentElement) wrapper.append(group);

      if (((index === 0 && !isLegal) || isContact) && node.matches('p')) {
        const heading = document.createElement('h2');
        heading.append(...node.childNodes);
        node.remove();
        group.append(heading);
      } else {
        group.append(node);
      }
    });
    wrapper.classList.add('footer-grid');
  });
}

/**
 * loads and decorates the footer
 * @param {Element} block The footer block element
 */
export default async function decorate(block) {
  let fragment;
  if (block.textContent.trim() || block.querySelector('img, picture, video')) {
    fragment = document.createElement('div');
    const wrapper = document.createElement('div');
    wrapper.className = 'default-content-wrapper';
    block.querySelectorAll(':scope > div > div').forEach((cell) => {
      wrapper.append(...cell.childNodes);
    });
    fragment.append(wrapper);
  } else {
    const footerMeta = getMetadata('footer');
    const footerPath = footerMeta ? new URL(footerMeta, window.location).pathname : sitePath('/footer');
    fragment = await loadFragment(footerPath);
    if (!fragment) throw new Error(`Footer fragment could not be loaded: ${footerPath}`);
    fragment.querySelectorAll('.footer > .footer-content, .essence-footer > .footer-content').forEach((content) => {
      content.parentElement.replaceWith(...content.childNodes);
    });
  }
  decorateFooterContent(fragment);

  // decorate footer DOM
  block.textContent = '';
  const footer = document.createElement('div');
  footer.className = 'footer-content';
  while (fragment.firstElementChild) footer.append(fragment.firstElementChild);

  block.append(footer);
}
