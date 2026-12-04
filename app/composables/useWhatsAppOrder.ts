export function useWhatsAppOrder() {
  const destination = useShopWhatsApp()

  return (lines: string[], verified: boolean) => {
    if (!verified || import.meta.dev || !destination || !lines.length) return ''
    return destination + '?text=' + encodeURIComponent(lines.join('\n').toWellFormed())
  }
}
