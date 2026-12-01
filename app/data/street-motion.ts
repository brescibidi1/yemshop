export const streetMotion = {
  duration: {
    micro: .16,
    standard: .26,
    entrance: .42,
    overlay: .36,
    exit: .22,
  },
  ease: {
    standard: 'power2.out',
    entrance: 'power3.out',
    exit: 'power2.in',
  },
  distance: {
    entrance: 16,
    parallax: 14,
  },
} as const
