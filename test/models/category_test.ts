import { expect, test } from 'vitest'

test('category slugs are unique within a store but reusable across stores', async () => {
  const firstStore = await StoreFactory.create({ slug: 'quarrel' })
  const secondStore = await StoreFactory.create({ slug: 'selvedge' })

  await CategoryFactory.create({
    storeId: firstStore.id,
    name: 'New arrivals',
    slug: 'new-arrivals',
  })

  const otherStoreCategory = await CategoryFactory.create({
    storeId: secondStore.id,
    name: 'New arrivals',
    slug: 'new-arrivals',
  })

  expect(otherStoreCategory.slug).toBe('new-arrivals')

  await expect(
    CategoryFactory.create({
      storeId: firstStore.id,
      name: 'Duplicate',
      slug: 'new-arrivals',
    }),
  ).rejects.toThrow(RecordInvalid)
})
