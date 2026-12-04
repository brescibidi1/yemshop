import { whatsappUrl } from '~~/shared/store-settings'

export function useWhatsAppOrder() {
  return (lines: string[], verifiedNumber?: string) => {
    const destination = whatsappUrl(verifiedNumber)
    if (import.meta.dev || !destination || !lines.length) return ''
    return destination + '?text=' + encodeURIComponent(lines.join('\n').toWellFormed())
  }
}
