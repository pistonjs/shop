import { expect, test } from 'vitest'
import { createStore } from '../support/store_helper.js'

test('category slugs are unique within a store but reusable across stores', async () => {
  const firstStore = await createStore({ slug: 'quarrel' })
  const secondStore = await createStore({ slug: 'selvedge' })

  await runInObject(Store, firstStore.id, async () => {
    await CategoryFactory.create({
      name: 'New arrivals',
      slug: 'new-arrivals',
    })

    await expect(
      CategoryFactory.create({
        name: 'Duplicate',
        slug: 'new-arrivals',
      }),
    ).rejects.toThrow(RecordInvalid)
  })

  const otherSlug = await runInObject(Store, secondStore.id, async () => {
    const category = await CategoryFactory.create({
      name: 'New arrivals',
      slug: 'new-arrivals',
    })
    return category.slug
  })

  expect(otherSlug).toBe('new-arrivals')
})
