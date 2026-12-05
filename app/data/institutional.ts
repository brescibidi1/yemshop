import { isLegalDocument, type LegalDocumentId } from './legal-documents'

export function isInstitutionalPage(value: unknown): value is LegalDocumentId | 'faq' {
  return typeof value === 'string' && (value === 'faq' || isLegalDocument(value))
}
