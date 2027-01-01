/**
 * Security headers of every document. Nothing may load from another website.
 *
 * Scripts inside the page are allowed, because Next.js needs them in a page that is prepared in advance.
 * The alternative, a new secret for every visit, makes every request slower. See docs/decisions.md.
 */
export const securityHeaders = (options: {
  development: boolean;
  /** Only with a real domain: a computer in the local network has no certificate. */
  secure: boolean;
  indexable: boolean;
}): Record<string, string> => {
  const { development, secure, indexable } = options;
  const policy = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${development ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "media-src 'none'",
    "object-src 'none'",
    "frame-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    ...(secure ? ['upgrade-insecure-requests'] : []),
  ].join('; ');
  return {
    'Content-Security-Policy': policy,
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
    ...(secure ? { 'Strict-Transport-Security': 'max-age=31536000' } : {}),
    ...(indexable ? {} : { 'X-Robots-Tag': 'noindex, nofollow' }),
  };
};
