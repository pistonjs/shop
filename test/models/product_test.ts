import { expect, test } from 'vitest'

test('validates product prices, stock, slugs and pattern settings', async () => {
  const store = await StoreFactory.create()

  await expect(
    ProductFactory.create({ storeId: store.id, price: 0 }),
  ).rejects.toMatchObject({
    name: 'RecordInvalid',
    errors: { price: ['Must be at least 1'] },
  })

  await expect(
    ProductFactory.create({ storeId: store.id, price: 12.5 }),
  ).rejects.toMatchObject({
    name: 'RecordInvalid',
    errors: { price: ['Must be a whole number'] },
  })

  await expect(
    ProductFactory.create({ storeId: store.id, stock: -1 }),
  ).rejects.toMatchObject({
    name: 'RecordInvalid',
    errors: { stock: ['Must be at least 0'] },
  })

  await expect(
    ProductFactory.create({
      storeId: store.id,
      patternColor1: 'javascript:alert(1)',
    }),
  ).rejects.toThrow(RecordInvalid)

  await expect(
    ProductFactory.create({
      storeId: store.id,
      patternMotif: 'unknown' as 'quarrel',
    }),
  ).rejects.toThrow(RecordInvalid)

  await expect(
    ProductFactory.create({ storeId: store.id, patternScale: 5 }),
  ).rejects.toThrow(RecordInvalid)

  await expect(
    ProductFactory.create({ storeId: store.id, patternRotation: 360 }),
  ).rejects.toThrow(RecordInvalid)
})

test('product slugs are unique within a store but allowed in different stores', async () => {
  const storeA = await StoreFactory.create({ slug: 'quarrel' })
  const storeB = await StoreFactory.create({ slug: 'selvedge' })

  await ProductFactory.create({ storeId: storeA.id, slug: 'cobalt-fan' })
  const productB = await ProductFactory.create({
    storeId: storeB.id,
    slug: 'cobalt-fan',
  })

  expect(productB.slug).toBe('cobalt-fan')

  await expect(
    ProductFactory.create({ storeId: storeA.id, slug: 'cobalt-fan' }),
  ).rejects.toThrow(RecordInvalid)
})
