export const StoreProfileFactory = factory(StoreProfile, ({ index }) => ({
  name: `Store ${index}`,
  tagline: `Goods from store ${index}.`,
  currency: 'USD' as const,
  accentColor: '#1d4e4f',
}))
