export const legalDocuments = {
  'conditions-de-vente': {
    status: 'draft',
    sections: ['sneaklab', 'produits', 'prix', 'commande', 'paiement', 'livraison-et-retrait', 'retractation', 'garanties', 'reclamations'],
  },
  confidentialite: {
    status: 'draft',
    sections: ['responsable', 'donnees', 'finalites', 'whatsapp', 'destinataires', 'transferts', 'conservation', 'droits', 'stockage'],
  },
  'mentions-legales': {
    status: 'draft',
    sections: ['boutique', 'hebergement', 'contenus'],
  },
  cookies: {
    status: 'information',
    sections: ['preferences', 'panier', 'regie', 'services-externes'],
  },
} as const

export type LegalDocumentId = keyof typeof legalDocuments

export function isLegalDocument(value: string): value is LegalDocumentId {
  return Object.hasOwn(legalDocuments, value)
}

// Update when the editorial text is revised, independently of deployments.
export const legalRevision = '2026-12-05'
