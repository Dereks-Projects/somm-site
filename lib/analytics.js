// lib/analytics.js
// Sends a named event to Google Analytics. Analytics loads on the live site
// only (see components/analytics/GoogleAnalytics.js), so on localhost, on
// Vercel previews, and before the script has loaded this quietly does nothing.

export function trackEvent(name, params = {}) {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
  window.gtag('event', name, params);
}