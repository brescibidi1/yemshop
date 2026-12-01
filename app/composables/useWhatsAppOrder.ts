export function useWhatsAppOrder() {
  const destination = useShopWhatsApp()

  return (lines: string[]) => {
    if (import.meta.dev || !destination || !lines.length) return ''
    return destination + '?text=' + encodeURIComponent(lines.join('\n'))
  }
}
