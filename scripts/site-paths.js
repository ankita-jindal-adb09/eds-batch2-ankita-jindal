export const SITE_ROOT = '';

export function sitePath(path = '/') {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  if (!SITE_ROOT) return normalizedPath;
  return normalizedPath === '/' ? `${SITE_ROOT}/` : `${SITE_ROOT}${normalizedPath}`;
}
