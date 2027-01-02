import { expect, test, vi } from 'vitest'
import { createStore } from '../support/store_helper.js'
import { signInAsOwner } from '../support/store_access.js'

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

  const admin = await signInAsOwner(store)
  const archived = await admin.post(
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
    productCount: 3,
  })
  expect(updated!.samples.map((sample) => sample.patternMotif)).toEqual([
    'herringbone',
    'scallop',
    'lattice',
  ])
})

test.each([true, false])(
  'both listings survive an address swap (new owner publishes first: %s)',
  async (newOwnerFirst) => {
    const first = await createStore({ slug: 'quarrel', name: 'Quarrel' })
    const second = await createStore({ slug: 'selvedge', name: 'Selvedge' })

    for (const store of [first, second]) {
      await runInObject(Store, store.id, async () => {
        await ProductFactory.create({ status: 'active' })
        await PublishListingJob.later()
      })
    }
    await runJobs()

    const firstHandle = await Store.find(first.id)
    const secondHandle = await Store.find(second.id)
    const moving = await firstHandle.rename({ slug: 'quarrel-studio' })
    await secondHandle.rename({ slug: 'quarrel' })
    await moving.rename({ slug: 'selvedge' })

    const publicationOrder = newOwnerFirst ? [second, first] : [first, second]
    for (const store of publicationOrder) {
      await runInObject(Store, store.id, () => PublishListingJob.later())
      await runJobs()

      const home = await request.get('/')
      expect(home.status).toBe(200)
      const page = await home.text()
      expect(page).toContain(
        'href="/stores/selvedge" aria-label="Open Quarrel"',
      )
      expect(page).toContain(
        'href="/stores/quarrel" aria-label="Open Selvedge"',
      )
      expect(await StoreListing.count()).toBe(2)
    }

    const listings = await StoreListing.order('id')
    expect(listings).toMatchObject([
      { objectId: first.id, name: 'Quarrel' },
      { objectId: second.id, name: 'Selvedge' },
    ])
  },
)

test('an older listing cannot replace a newer one published in the same millisecond', async () => {
  const store = await createStore({ slug: 'quarrel', name: 'Quarrel' })
  const time = Date.UTC(2027, 0, 1, 0, 0, 0, 123)

  await runInObject(Store, store.id, async () => {
    const clock = vi.spyOn(Date, 'now').mockReturnValue(time)
    const oldSnapshot = Promise.withResolvers<void>()
    const resumeOldWrite = Promise.withResolvers<void>()
    const upsert = StoreListing.upsertForStore.bind(StoreListing)
    const write = vi
      .spyOn(StoreListing, 'upsertForStore')
      .mockImplementationOnce(async (listing) => {
        oldSnapshot.resolve()
        await resumeOldWrite.promise
        await upsert(listing)
      })

    const older = PublishListingJob.now()
    try {
      await Promise.race([oldSnapshot.promise, older])
      const profile = await StoreProfile.current()
      await profile.update({ name: 'Quarrel Studio' })
      await ProductFactory.create({ status: 'active' })
      await PublishListingJob.now()
    } finally {
      resumeOldWrite.resolve()
      try {
        await older
      } finally {
        write.mockRestore()
        clock.mockRestore()
      }
    }
  })

  const listing = await StoreListing.where({ objectId: store.id }).first()
  expect(listing).toMatchObject({ name: 'Quarrel Studio', productCount: 1 })
  expect(listing?.updatedAt.getTime()).toBe(time + 1)
})
