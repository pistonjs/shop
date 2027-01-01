export const StoreListingFactory = factory(StoreListing, ({ index }) => ({
  objectId: crypto.randomUUID(),
  name: `Store ${index}`,
  tagline: `Goods from store ${index}.`,
  currency: 'USD' as const,
  accentColor: '#1d4e4f',
  productCount: 0,
  samplePatterns: '[]',
}))
