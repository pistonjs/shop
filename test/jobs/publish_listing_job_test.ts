import { env } from 'cloudflare:workers'
import { afterEach, expect, test } from 'vitest'
import { createStore } from '../support/store_helper.js'

afterEach(() => {
  delete env.ADMIN_OPEN
})

test('PublishListingJob upserts StoreListing with settings, count and three sample patterns', async () => {
  const store = await createStore({
    name: 'Quarrel',
    slug: 'quarrel',
    tagline: 'Glazed ceramic tiles.',
    currency: 'EUR',
    accentColor: '#1d4e4f',
  })

  const firstId = await runInObject(Store, store.id, async () => {
    const first = await ProductFactory.create({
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
    await PublishListingJob.later()
    return first.id
  })

  assertEnqueued(PublishListingJob)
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

  env.ADMIN_OPEN = 'true'
  const archived = await request.post(
    `/admin/quarrel/products/${firstId}/archive`,
    {},
  )
  assertRedirect(archived, '/admin/quarrel/products', 303)
  assertEnqueued(PublishListingJob)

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

test('a store can publish under a reused slug before the previous owner publishes', async () => {
  const first = await createStore({ slug: 'quarrel' })
  const second = await createStore({ slug: 'selvedge' })

  for (const store of [first, second]) {
    await runInObject(Store, store.id, () => PublishListingJob.later())
  }
  await runJobs()

  await (await Store.find(first.id)).rename({ slug: 'quarrel-studio' })
  await (await Store.find(second.id)).rename({ slug: 'quarrel' })

  await runInObject(Store, second.id, () => PublishListingJob.later())
  await runJobs()
  expect(await StoreListing.count()).toBe(1)
  expect(await StoreListing.first()).toMatchObject({
    objectId: second.id,
    slug: 'quarrel',
  })

  await runInObject(Store, first.id, () => PublishListingJob.later())
  await runJobs()
  const listings = await StoreListing.order('slug')
  expect(listings).toMatchObject([
    { objectId: second.id, slug: 'quarrel' },
    { objectId: first.id, slug: 'quarrel-studio' },
  ])
})
