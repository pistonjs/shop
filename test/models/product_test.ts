import { expect, test } from 'vitest'
import { createStore } from '../support/store_helper.js'

test('validates product prices, stock, slugs and pattern settings', async () => {
  const store = await createStore()

  await runInObject(Store, store.id, async () => {
    await expect(ProductFactory.create({ price: 0 })).rejects.toMatchObject({
      name: 'RecordInvalid',
      errors: { price: ['Must be at least 1'] },
    })

    await expect(ProductFactory.create({ price: 12.5 })).rejects.toMatchObject({
      name: 'RecordInvalid',
      errors: { price: ['Must be a whole number'] },
    })

    await expect(ProductFactory.create({ stock: -1 })).rejects.toMatchObject({
      name: 'RecordInvalid',
      errors: { stock: ['Must be at least 0'] },
    })

    await expect(
      ProductFactory.create({
        patternColor1: 'javascript:alert(1)',
      }),
    ).rejects.toThrow(RecordInvalid)

    await expect(
      ProductFactory.create({
        patternMotif: 'unknown' as 'quarrel',
      }),
    ).rejects.toThrow(RecordInvalid)

    await expect(ProductFactory.create({ patternScale: 5 })).rejects.toThrow(
      RecordInvalid,
    )

    await expect(
      ProductFactory.create({ patternRotation: 360 }),
    ).rejects.toThrow(RecordInvalid)
  })
})

test('product slugs are unique within a store but allowed in different stores', async () => {
  const storeA = await createStore({ slug: 'quarrel' })
  const storeB = await createStore({ slug: 'selvedge' })

  await runInObject(Store, storeA.id, async () => {
    await ProductFactory.create({ slug: 'cobalt-fan' })

    await expect(ProductFactory.create({ slug: 'cobalt-fan' })).rejects.toThrow(
      RecordInvalid,
    )
  })

  const slugB = await runInObject(Store, storeB.id, async () => {
    const product = await ProductFactory.create({ slug: 'cobalt-fan' })
    return product.slug
  })

  expect(slugB).toBe('cobalt-fan')
})
