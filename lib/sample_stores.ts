export const SAMPLE_STORE_SLUGS = ['quarrel', 'selvedge'] as const
export const SAMPLE_OWNER_EMAIL = 'owner@example.com'
export const SAMPLE_STAFF_EMAIL = 'staff@example.com'
export const reservedSampleSlugMessage =
  'This address is reserved for a sample store.'

export function isSampleStoreSlug(slug: string): boolean {
  return (SAMPLE_STORE_SLUGS as readonly string[]).includes(slug)
}

export function isSampleEmail(email: string): boolean {
  return [SAMPLE_OWNER_EMAIL, SAMPLE_STAFF_EMAIL].includes(email)
}
