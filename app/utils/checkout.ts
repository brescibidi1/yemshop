import { cartLinePricing, cartLineVariant, type CartLine } from '~/composables/useShopCart'

import { formatPhone, type Reception } from '~~/shared/store-settings'
export { formatPhone, nationalPhone, normalizeCustomerPhone, type Reception } from '~~/shared/store-settings'
export interface CheckoutDetails {
  name: string
  phone: string
  reception: Reception
  city: string
  neighborhood: string
  directions: string
  note: string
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
