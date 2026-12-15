const ALLOWED_PREFIXES = ['/dashboard', '/crowd-entries'];

export function getSafeRedirectPath(
  candidate: unknown,
  fallback = '/dashboard',
): string {
  if (typeof candidate !== 'string') return fallback;
  if (!candidate.startsWith('/') || candidate.startsWith('//')) {
    return fallback;
  }
  if (candidate === '/login') {
    return fallback;
  }
  const matchesAllowed = ALLOWED_PREFIXES.some(
    (prefix) => candidate === prefix || candidate.startsWith(`${prefix}?`),
  );
  return matchesAllowed ? candidate : fallback;
}
