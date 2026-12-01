import type { Piece } from './lookbook'
import { homeCampaigns } from './home-campaigns'

function sample(id: string, slug: string, category: Piece['category'], price: number, sizes: string[] = [], image?: string): Piece {
  const primary = image ?? `/images/${id}.webp`
  const detail = `/images/${id}-detail.webp`
  return {
    id, reference: id, slug, category, price, sizes,
    images: image ? [primary] : [primary, detail],
    imagePresentation: image ? { [primary]: 'cutout' } : { [primary]: 'photo', [detail]: 'detail' },
  }
}

export const developmentPieces: Piece[] = [
  {
    ...sample('TRK-01', 'baskets-transit', 'sneakers', 24500, ['39', '40', '41', '42', '43', '44']),
    colors: ['Écru et noir', 'Noir'],
    details: {
      description: [
        'La Transit reprend les lignes d’une basket rétro. Les empiècements dessinent des contrastes sur le côté, sur une silhouette basse à lacets.',
        'Porte-la avec un jean droit ou un pantalon ample pour laisser la semelle crantée bien visible.',
      ],
      specifications: [
        { label: 'Silhouette', value: 'Basket basse' },
        { label: 'Fermeture', value: 'Lacets' },
        { label: 'Dessus', value: 'Empiècements en cuir et mesh' },
        { label: 'Semelle extérieure', value: 'Profil cranté' },
      ],
      highlights: [
        'Empiècements contrastés sur les côtés.',
        'Lacets réglables sur toute la longueur du cou-de-pied.',
        'Tirette arrière pour faciliter l’enfilage.',
      ],
      care: [
        'Retire la poussière avec une brosse souple.',
        'Nettoie les empiècements avec un chiffon légèrement humide.',
        'Laisse sécher à l’air libre, à l’écart d’une source de chaleur.',
      ],
      delivery: [
        'Indique ta pointure et ton coloris dans la demande. La boutique confirme les modalités de livraison sur WhatsApp avant la commande.',
        'Pour un retour lié à la pointure, contacte la boutique avec la référence TRK-01 et la taille reçue. Consulte les conditions de retour avant de renvoyer l’article.',
      ],
    },
  },
  sample('ANG-02', 'escarpins-angle-vif', 'heels', 19500, ['36', '37', '38', '39', '40']),
  sample('BLK-03', 't-shirt-bitume', 'shirts', 8500, ['S', 'M', 'L', 'XL']),
  sample('VIS-04', 'casquette-visiere-basse', 'caps', 6500),
  sample('UTL-05', 'sacoche-utilitaire', 'bags', 12500),
  { ...sample('COM-06', 'baskets-comete', 'sneakers', 27000, ['39', '40', '41', '42', '43'], homeCampaigns.sneakers), colors: ['Crème et orange'] },
  { ...sample('NTE-07', 'escarpins-nuit', 'heels', 22000, ['36', '37', '38', '39', '40'], homeCampaigns.heels), colors: ['Noir'] },
  { ...sample('PLT-08', 'portefeuille-pli', 'wallets', 7500, [], homeCampaigns.wallets), displayColor: 'Marron' },
]
