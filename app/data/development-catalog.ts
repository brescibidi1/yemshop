import type { Piece } from './lookbook'
import { homeCampaigns } from './home-campaigns'

function sample(id: string, slug: string, category: Piece['category'], price: number, sizes: string[] = [], image?: string): Piece {
  return { id, reference: id, slug, category, price, sizes, images: image ? [image] : [`/images/${id}.webp`, `/images/${id}-detail.webp`] }
}

export const developmentPieces: Piece[] = [
  sample('TRK-01', 'baskets-transit', 'sneakers', 24500, ['39', '40', '41', '42', '43', '44']),
  sample('ANG-02', 'escarpins-angle-vif', 'heels', 19500, ['36', '37', '38', '39', '40']),
  sample('BLK-03', 't-shirt-bitume', 'shirts', 8500, ['S', 'M', 'L', 'XL']),
  sample('VIS-04', 'casquette-visiere-basse', 'caps', 6500),
  sample('UTL-05', 'sacoche-utilitaire', 'bags', 12500),
  { ...sample('COM-06', 'baskets-comete', 'sneakers', 27000, ['39', '40', '41', '42', '43'], homeCampaigns.sneakers), colors: ['Crème et orange'] },
  { ...sample('NTE-07', 'escarpins-nuit', 'heels', 22000, ['36', '37', '38', '39', '40'], homeCampaigns.heels), colors: ['Noir'] },
  sample('PLT-08', 'portefeuille-pli', 'wallets', 7500, [], homeCampaigns.wallets),
]
