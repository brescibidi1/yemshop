export const sizeGuideSections = ['sneakers', 'heels', 'shirts', 'caps'] as const
export type SizeGuideSection = typeof sizeGuideSections[number]

export function sizeGuideSection(value: unknown): SizeGuideSection {
  return sizeGuideSections.find(section => section === value) ?? 'sneakers'
}

export function useShopSizeGuide() {
  const open = useState('shop-size-guide-open', () => false)
  const context = useState<{ section: SizeGuideSection; product?: string }>('shop-size-guide-context', () => ({ section: 'sneakers' }))
  function show(section?: SizeGuideSection, product?: string) {
    context.value = { section: section ?? 'sneakers', product }
    open.value = true
  }
  return { open, context, show }
}
