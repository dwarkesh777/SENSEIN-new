export function sanitizeHref(rawHref: unknown, fallback: string = '/shop'): string {
  const str = String(rawHref || '').trim();
  if (!str) return fallback;

  // Permit safe single-slash relative routes (reject protocol-relative '//evil.com')
  if (str.startsWith('/') && !str.startsWith('//')) {
    return str;
  }

  try {
    const parsed = new URL(str);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // Reject malformed or dangerous scheme URLs (e.g. javascript:, data:)
  }

  return fallback;
}
