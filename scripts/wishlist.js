const PROFILE_KEY = 'essence-profile';
const WISHLISTS_KEY = 'essence-wishlists';
const GUEST_WISHLIST_OWNER = 'guest';
export const WISHLIST_UPDATED_EVENT = 'wishlist:updated';

function readJSON(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch (e) {
    return fallback;
  }
}

function normalizeText(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function getPathFromUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return '';
  try {
    return new URL(url, window.location.origin).pathname.replace(/\.html$/, '');
  } catch (e) {
    return '';
  }
}

function getWishlists() {
  const saved = readJSON(WISHLISTS_KEY, {});
  return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
}

function saveWishlists(wishlists, owner) {
  const items = wishlists[owner];
  const count = Array.isArray(items) ? items.filter((item) => item?.id).length : 0;
  localStorage.setItem(WISHLISTS_KEY, JSON.stringify(wishlists));
  window.dispatchEvent(new CustomEvent(WISHLIST_UPDATED_EVENT, {
    detail: {
      owner,
      count,
    },
  }));
}

export function getWishlistOwner(profile = readJSON(PROFILE_KEY, {})) {
  const username = normalizeText(profile?.username);
  const contact = normalizeText(profile?.contact);
  return username || contact ? [username, contact].filter(Boolean).join('|') : GUEST_WISHLIST_OWNER;
}

export function getWishlist(owner = getWishlistOwner()) {
  const items = getWishlists()[owner];
  return Array.isArray(items) ? items
    .filter((item) => item?.id)
    .map((item) => ({
      ...item,
      path: item.path || getPathFromUrl(item.url),
    })) : [];
}

function saveWishlist(owner, items) {
  const wishlists = getWishlists();
  if (items.length) wishlists[owner] = items;
  else delete wishlists[owner];
  saveWishlists(wishlists, owner);
}

export function createWishlistItem(product) {
  return {
    id: product.id,
    name: product.name,
    price: product.price,
    image: product.image,
    url: product.url,
    path: product.path || getPathFromUrl(product.url),
  };
}

export function isWishlisted(id, owner = getWishlistOwner()) {
  return getWishlist(owner).some((item) => item.id === id);
}

export function toggleWishlistItem(product, owner = getWishlistOwner()) {
  const wishlist = getWishlist(owner);
  const exists = wishlist.some((item) => item.id === product.id);
  const next = exists
    ? wishlist.filter((item) => item.id !== product.id)
    : [...wishlist, createWishlistItem(product)];
  saveWishlist(owner, next);
  return { wishlisted: !exists, count: next.length };
}

export function removeWishlistItem(id, owner = getWishlistOwner()) {
  const wishlist = getWishlist(owner);
  const next = wishlist.filter((item) => item.id !== id);
  if (next.length === wishlist.length) return { removed: false, count: wishlist.length };
  saveWishlist(owner, next);
  return { removed: true, count: next.length };
}

export function syncWishlistOwner(profile) {
  const owner = getWishlistOwner(profile);
  if (owner === GUEST_WISHLIST_OWNER) return;
  const guestWishlist = getWishlist(GUEST_WISHLIST_OWNER);
  if (!guestWishlist.length) return;
  const ownerWishlist = getWishlist(owner);
  const known = new Set(ownerWishlist.map((item) => item.id));
  const merged = [...ownerWishlist];
  guestWishlist.forEach((item) => {
    if (!known.has(item.id)) {
      merged.push(item);
      known.add(item.id);
    }
  });
  const wishlists = getWishlists();
  wishlists[owner] = merged;
  delete wishlists[GUEST_WISHLIST_OWNER];
  saveWishlists(wishlists, owner);
}
