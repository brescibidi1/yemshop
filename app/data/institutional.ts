export const institutionalPages = {
  'conditions-de-vente': true,
  confidentialite: true,
  cookies: true,
  'mentions-legales': true,
  contact: true,
  faq: true,
} as const

export function isInstitutionalPage(value: unknown): value is keyof typeof institutionalPages {
  return typeof value === 'string' && Object.hasOwn(institutionalPages, value)
}
