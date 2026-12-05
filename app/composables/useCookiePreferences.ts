export function useCookiePreferences() {
  return useState('storefront-cookie-preferences-open', () => false)
}
