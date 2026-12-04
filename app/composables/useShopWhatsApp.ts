import { useStorefrontSettings } from './usePublicStoreSettings'
import { whatsappUrl } from '~~/shared/store-settings'

export function useShopWhatsApp() {
  const settings = useStorefrontSettings()
  return computed(() => whatsappUrl(settings.value?.whatsapp))
}
