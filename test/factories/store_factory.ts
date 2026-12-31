export const StoreFactory = factory(Store, ({ index }) => ({
  name: `Store ${index}`,
  slug: `store-${index}`,
  tagline: `Goods from store ${index}.`,
  currency: 'USD' as const,
  accentColor: '#1d4e4f',
}))
