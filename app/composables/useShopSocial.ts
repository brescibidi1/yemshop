export function useShopSocial() {
  const config = useRuntimeConfig().public
  const instagram = String(config.instagramUsername).trim()
  const snapchat = String(config.snapchatUsername).trim()

  return [
    { id: 'whatsapp', name: 'WhatsApp', url: useShopWhatsApp() },
    { id: 'instagram', name: 'Instagram', url: /^[a-zA-Z0-9_](?:[a-zA-Z0-9_.]{0,28}[a-zA-Z0-9_])?$/.test(instagram) ? `https://www.instagram.com/${instagram}/` : '' },
    { id: 'snapchat', name: 'Snapchat', url: /^[a-zA-Z][a-zA-Z0-9._-]{2,14}$/.test(snapchat) ? `https://www.snapchat.com/add/${snapchat}` : '' },
  ]
}
