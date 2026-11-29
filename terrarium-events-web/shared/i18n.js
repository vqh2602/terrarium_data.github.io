import { en } from './translations/en.js';

export function resolveLanguage({ nativeLanguage, search = '', browserLanguage = 'en' } = {}) {
  const params = new URLSearchParams(search);
  const selected = nativeLanguage || params.get('lang') || params.get('language') || browserLanguage;
  return String(selected).toLowerCase().split(/[-_]/)[0] === 'vi' ? 'vi' : 'en';
}

// The app's explicit selection takes priority over the device/browser language.
export const language = resolveLanguage({
  nativeLanguage: globalThis.terrariumLanguage,
  search: globalThis.location?.search,
  browserLanguage: globalThis.navigator?.language
});
export const locale = language === 'vi' ? 'vi-VN' : 'en-US';

// Tagged templates keep dynamic item names and quantities out of translation keys.
export function tr(source, ...values) {
  const key = Array.isArray(source)
    ? source.map((part, i) => part + (i < values.length ? `{${i}}` : '')).join('')
    : source;
  const translated = language === 'en' ? (en[key] ?? key) : key;
  return String(translated).replace(/\{(\d+)\}/g, (placeholder, index) =>
    index < values.length ? String(values[index]) : placeholder);
}

export function localizedURL(href) {
  const url = new URL(href, location.href);
  if (url.origin === location.origin) url.searchParams.set('lang', language);
  return url.href;
}

export function localizeShell(root = document) {
  root.documentElement.lang = language;
  for (const element of root.querySelectorAll('[data-i18n]')) {
    element.textContent = tr(element.textContent);
  }
  for (const element of root.querySelectorAll('[aria-label]')) {
    element.setAttribute('aria-label', tr(element.getAttribute('aria-label')));
  }
  for (const link of root.querySelectorAll('a[href]')) {
    link.href = localizedURL(link.getAttribute('href'));
  }
}
