// ─── URL Validation Utilities ────────────────────────────────────────────────

/**
 * Validates that a string is a proper absolute URL (http/https).
 */
export function isValidUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Validates LinkedIn profile URLs.
 * Accepts:
 *   https://linkedin.com/in/<handle>
 *   https://www.linkedin.com/in/<handle>
 */
export function isValidLinkedInUrl(value: string): boolean {
  if (!value || !value.trim()) return true; // optional field — empty is fine
  const trimmed = value.trim();
  const pattern = /^https?:\/\/(www\.)?linkedin\.com\/in\/[A-Za-z0-9\-_%]+\/?$/i;
  return pattern.test(trimmed);
}

/**
 * Validates a portfolio / project link.
 * Accepts any valid http/https URL.
 * Empty string is valid (optional field).
 */
export function isValidPortfolioUrl(value: string): boolean {
  if (!value || !value.trim()) return true; // optional
  return isValidUrl(value.trim());
}

/**
 * Ensures a URL is absolute with a scheme.
 * If the user typed "linkedin.com/..." we add https://.
 */
export function normaliseUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}
