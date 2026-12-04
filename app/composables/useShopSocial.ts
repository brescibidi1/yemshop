import { useStorefrontSettings } from './usePublicStoreSettings'
import { socialUrl, whatsappUrl } from '~~/shared/store-settings'

export function useShopSocial() {
  const settings = useStorefrontSettings()
  return computed(() => [
    { id: 'whatsapp', name: 'WhatsApp', url: whatsappUrl(settings.value?.whatsapp) },
    { id: 'instagram', name: 'Instagram', url: socialUrl('instagram', settings.value?.instagram) },
    { id: 'snapchat', name: 'Snapchat', url: socialUrl('snapchat', settings.value?.snapchat) },
  ].filter(channel => channel.url))
}
