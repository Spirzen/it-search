export function sitePath(relativePath = '') {
  const base = import.meta.env.BASE_URL ?? '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  if (!relativePath) {
    return normalizedBase === '//' ? '/' : normalizedBase;
  }
  return `${normalizedBase}${relativePath.replace(/^\//, '')}`;
}
