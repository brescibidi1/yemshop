import { cartLinePricing, cartLineVariant, type CartLine } from '~/composables/useShopCart'

export type Reception = 'delivery' | 'pickup'
export interface CheckoutDetails {
  name: string
  phone: string
  reception: Reception
  city: string
  neighborhood: string
  directions: string
  note: string
}

export function nationalPhone(input: string) {
  const digits = input.replace(/\D/g, '')
  if (input.trim().startsWith('+') && !digits.startsWith('229')) return digits
  if (digits.startsWith('00229')) return digits.slice(5)
  return digits.startsWith('229') && (input.trim().startsWith('+') || digits.length > 10) ? digits.slice(3) : digits
}

export function formatPhone(digits: string) {
  return digits.match(/.{1,2}/g)?.join(' ') ?? ''
}

export function normalizeCustomerPhone(digits: string) {
  return /^01\d{8}$/.test(digits) ? '+229' + digits : ''
}

export function formatCheckoutMessage(
  lines: readonly CartLine[], details: CheckoutDetails, total: number,
  nameOf: (line: CartLine) => string, price: (amount: number) => string, brand: string,
) {
  const fields = (pairs: [string, string][], prefix = '') => pairs
    .filter(([, value]) => value.trim()).map(([label, value]) => prefix + label + ' : ' + value.trim())
  return [
    `Bonjour ${brand},`, '', 'Je souhaite commander les articles suivants :', '', '*MA SÉLECTION*', '',
    ...lines.flatMap((line, index) => [
      `${index + 1}. ${nameOf(line)}`,
      ...fields([
        ['Référence', line.piece.reference ?? ''],
        ['Variante', cartLineVariant(line)?.label ?? ''],
        [['sneakers', 'heels'].includes(line.piece.category) ? 'Pointure' : 'Taille', line.size],
        ['Couleur', line.color ?? ''],
        ['Quantité', String(line.quantity)],
        ['Prix unitaire', price(cartLinePricing(line).price)],
      ], '• '), '',
    ]),
    `*Total des articles : ${price(total)}*`, '', '*MES INFORMATIONS*', '',
    ...fields([
      ['Nom', details.name], ['WhatsApp', '+229 ' + formatPhone(details.phone.slice(4))],
      ['Réception', details.reception === 'delivery' ? 'Livraison' : 'Retrait'],
      ...(details.reception === 'delivery' ? [
        ['Ville ou commune', details.city], ['Quartier', details.neighborhood], ['Précisions', details.directions],
      ] as [string, string][] : []),
      ['Note', details.note],
    ]),
    '', 'Merci de me confirmer la disponibilité des articles ainsi que les modalités de réception et de paiement.',
  ]
}
