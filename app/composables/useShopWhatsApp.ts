export function useShopWhatsApp() {
  const number = String(useRuntimeConfig().public.whatsappNumber).trim().replace(/^\+/, '').replace(/[\s().-]/g, '')
  return /^[1-9]\d{7,14}$/.test(number) ? `https://wa.me/${number}` : ''
}
