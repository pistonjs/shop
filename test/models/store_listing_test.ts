import { expect, test } from 'vitest'

test('StoreListing stores listing fields and parses sample patterns', async () => {
  const samplePatterns = JSON.stringify([
    {
      id: 1,
      patternMotif: 'quarrel',
      patternColor1: '#f2eadf',
      patternColor2: '#b55d2c',
      patternColor3: '#384745',
      patternColor4: null,
      patternScale: 64,
      patternRotation: 0,
    },
  ])

  const record = await StoreListingFactory.create({
    slug: 'quarrel',
    name: 'Quarrel',
    currency: 'EUR',
    productCount: 3,
    samplePatterns,
  })

  const found = await StoreListing.find(record.id)
  expect(found.slug).toBe('quarrel')
  expect(found.productCount).toBe(3)
  expect(found.samples).toHaveLength(1)
  expect(found.samples[0]?.patternMotif).toBe('quarrel')
})
