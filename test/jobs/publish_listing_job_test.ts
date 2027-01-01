import { expect, test } from 'vitest'
import { createStore } from '../support/store_helper.js'

test('PublishListingJob upserts StoreListing with settings, count and three sample patterns', async () => {
  const store = await createStore({
    name: 'Quarrel',
    slug: 'quarrel',
    tagline: 'Glazed ceramic tiles.',
    currency: 'EUR',
    accentColor: '#1d4e4f',
  })

  assertEnqueued(PublishListingJob)

  await runInObject(Store, store.id, async () => {
    await ProductFactory.create({
      name: 'First',
      slug: 'first',
      status: 'active',
      patternMotif: 'quarrel',
    })
    await ProductFactory.create({
      name: 'Second',
      slug: 'second',
      status: 'active',
      patternMotif: 'herringbone',
    })
    await ProductFactory.create({
      name: 'Draft item',
      slug: 'draft-item',
      status: 'draft',
      patternMotif: 'checker',
    })
    await ProductFactory.create({
      name: 'Third',
      slug: 'third',
      status: 'active',
      patternMotif: 'scallop',
    })
    await ProductFactory.create({
      name: 'Fourth',
      slug: 'fourth',
      status: 'active',
      patternMotif: 'lattice',
    })
  })

  await runJobs()

  const listing = await StoreListing.where({ objectId: store.id }).first()
  expect(listing).not.toBeNull()
  expect(listing).toMatchObject({
    slug: 'quarrel',
    name: 'Quarrel',
    tagline: 'Glazed ceramic tiles.',
    currency: 'EUR',
    accentColor: '#1d4e4f',
    productCount: 4,
  })
  expect(listing!.samples.map((sample) => sample.patternMotif)).toEqual([
    'quarrel',
    'herringbone',
    'scallop',
  ])

  // Archiving a product and renaming updates the same listing row.
  await runInObject(Store, store.id, async () => {
    const first = (await Product.where({ slug: 'first' }).first())!
    await first.update({ status: 'archived' })
  })
  const handle = await Store.find(store.id)
  await handle.rename({ slug: 'quarrel-tiles' })
  await runJobs()

  expect(await StoreListing.count()).toBe(1)
  const updated = await StoreListing.where({ objectId: store.id }).first()
  expect(updated).toMatchObject({
    slug: 'quarrel-tiles',
    productCount: 3,
  })
  expect(updated!.samples.map((sample) => sample.patternMotif)).toEqual([
    'herringbone',
    'scallop',
    'lattice',
  ])
})
