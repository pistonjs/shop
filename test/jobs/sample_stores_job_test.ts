import { expect, test, vi } from 'vitest'
import { quarrel } from '../../db/sample_stores/quarrel.js'
import { selvedge } from '../../db/sample_stores/selvedge.js'
import { SAMPLE_OWNER_EMAIL } from '../../lib/sample_stores.js'
import { createStore } from '../support/store_helper.js'

test('schedule enqueues hourly sample creation and daily sample reset with session cleanup', async () => {
  await runSchedule('0 * * * *')
  assertEnqueued(SampleStoresJob, { reset: false })
  assertNotEnqueued(SampleStoresJob, { reset: true })
  assertNotEnqueued(CleanExpiredSessionsJob)

  await runSchedule('0 4 * * *')
  assertEnqueued(SampleStoresJob, { reset: true })
  assertEnqueued(CleanExpiredSessionsJob)
})

test('SampleStoresJob creates missing sample stores once and is safe to repeat or overlap', async () => {
  await Promise.all([SampleStoresJob.now({}), SampleStoresJob.now({})])

  const quarrelStore = await Store.findBy({ slug: quarrel.slug })
  const selvedgeStore = await Store.findBy({ slug: selvedge.slug })

  const listings = await StoreListing.order('name')
  expect(listings).toMatchObject([
    { objectId: quarrelStore.id, name: quarrel.name },
    { objectId: selvedgeStore.id, name: selvedge.name },
  ])

  // Modify Quarrel stock; a non-reset run preserves existing data.
  await runInObject(Store, quarrelStore.id, async () => {
    const tile = await Product.where({ slug: 'ochre-lozenge' }).first()
    if (!tile) throw new Error('Expected seeded product ochre-lozenge.')
    await tile.update({ stock: 1 })
  })

  await SampleStoresJob.now({})

  expect(
    await runInObject(Store, quarrelStore.id, async () => {
      return (await Product.where({ slug: 'ochre-lozenge' }).first())?.stock
    }),
  ).toBe(1)
})

test('SampleStoresJob fails, so that it runs again, while an unfinished creation holds the address', async () => {
  const { slug } = quarrel
  await RegisteredObject.create({
    objectClass: 'Store',
    uuid: crypto.randomUUID(),
    lookup: JSON.stringify({ slug }),
    lookupKey: JSON.stringify(['Store', [['slug', slug]]]),
    state: 'pending',
  })

  await expect(SampleStoresJob.now({})).rejects.toBeInstanceOf(RecordInvalid)
})

test('SampleStoresJob with reset restores sample stores and leaves visitor stores untouched', async () => {
  await SampleStoresJob.now({})
  await SampleStoresJob.seedAccounts()

  const quarrelStore = await Store.findBy({ slug: quarrel.slug })
  const visitor = await UserFactory.create({ email: 'visitor@example.com' })
  await visitor.openStore({ name: 'Visitor Shop', slug: 'visitor-shop' })
  const visitorStore = await Store.findBy({ slug: 'visitor-shop' })

  await runInObject(Store, visitorStore.id, async () => {
    await ProductFactory.create({
      name: 'Visitor Vase',
      slug: 'visitor-vase',
      stock: 3,
      status: 'active',
    })
  })

  // Mutate Quarrel: deplete stock, add a visitor cart, order, product, category and profile edit.
  await runInObject(Store, quarrelStore.id, async () => {
    const tile = await Product.where({ slug: 'ochre-lozenge' }).first()
    if (!tile) throw new Error('Expected seeded product ochre-lozenge.')
    await tile.update({ stock: 0 })

    const extraCategory = await CategoryFactory.create({
      name: 'Temporary',
      slug: 'temporary',
    })
    await ProductFactory.create({
      categoryId: extraCategory.id,
      name: 'Temporary Tile',
      slug: 'temporary-tile',
    })

    const cart = await Cart.add(tile.id, 1, undefined).catch(() =>
      CartFactory.create(),
    )
    await OrderFactory.create({
      cartId: cart.id,
      orderNumber: 'QUA-9999',
      customerName: 'Real Visitor',
      customerEmail: 'real@example.com',
      shippingAddress: '99 Private Street',
    })
    await CartFactory.create()

    const profile = await StoreProfile.current()
    await profile.update({ name: 'Edited Quarrel', tagline: 'Changed.' })
    await PublishListingJob.now()
  })

  expect(
    (await StoreListing.where({ objectId: quarrelStore.id }).first())?.name,
  ).toBe('Edited Quarrel')

  await SampleStoresJob.now({ reset: true })

  await runInObject(Store, quarrelStore.id, async () => {
    const profile = await StoreProfile.current()
    expect(profile).toMatchObject({
      name: quarrel.name,
      tagline: quarrel.tagline,
      currency: quarrel.currency,
      accentColor: quarrel.accentColor,
    })

    const tile = await Product.where({ slug: 'ochre-lozenge' }).first()
    expect(tile?.stock).toBe(24)
    expect(await Product.where({ slug: 'temporary-tile' }).first()).toBeNull()
    expect(await Category.where({ slug: 'temporary' }).first()).toBeNull()

    const orders = await Order.order('orderNumber')
    expect(orders.map((order) => order.orderNumber)).toEqual([
      'QUA-1001',
      'QUA-1002',
    ])
    expect(orders.map((order) => order.customerName)).not.toContain(
      'Real Visitor',
    )
    expect(await Cart.count()).toBe(quarrel.orders.length)
  })

  // D1 listing is restored as well.
  expect(
    await StoreListing.where({ objectId: quarrelStore.id }).first(),
  ).toMatchObject({
    name: quarrel.name,
    tagline: quarrel.tagline,
  })

  // Visitor store is untouched.
  await runInObject(Store, visitorStore.id, async () => {
    expect((await StoreProfile.current()).name).toBe('Visitor Shop')
    expect(await Product.where({ slug: 'visitor-vase' }).count()).toBe(1)
  })
})

test('SampleStoresJob refuses to reset a store owned by anyone other than the sample owner', async () => {
  const foreignStore = await createStore({
    slug: quarrel.slug,
    name: 'Not A Sample',
  })
  const outsider = await UserFactory.create({ email: 'outsider@example.com' })
  await MembershipFactory.create({
    objectId: foreignStore.id,
    userId: outsider.id,
    role: 'owner',
  })

  await SampleStoresJob.now({ reset: true })

  await runInObject(Store, foreignStore.id, async () => {
    expect((await StoreProfile.current()).name).toBe('Not A Sample')
    expect(await Product.count()).toBe(0)
  })

  // Selvedge (unowned) was still created and seeded.
  const selvedgeStore = await Store.findBy({ slug: selvedge.slug })
  expect(
    await runInObject(Store, selvedgeStore.id, async () => {
      return (await StoreProfile.current()).name
    }),
  ).toBe(selvedge.name)
})

test('seedAccounts fails clearly before stores exist and seeds D1 only once stores are ready', async () => {
  await expect(SampleStoresJob.seedAccounts()).rejects.toThrow(
    /Wait for the hourly SampleStoresJob/,
  )
  expect(await User.count()).toBe(0)
  expect(await Membership.count()).toBe(0)

  await SampleStoresJob.now({})

  const findBySpy = vi.spyOn(Store, 'findBy')
  const createSpy = vi.spyOn(Store, 'create')
  const findSpy = vi.spyOn(Store, 'find')
  const getSpy = vi.spyOn(Store, 'get')
  const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})

  try {
    await SampleStoresJob.seedAccounts()
    expect(findBySpy).not.toHaveBeenCalled()
    expect(createSpy).not.toHaveBeenCalled()
    expect(findSpy).not.toHaveBeenCalled()
    expect(getSpy).not.toHaveBeenCalled()

    const owner = await User.where({ email: SAMPLE_OWNER_EMAIL }).first()
    const staff = await User.where({ email: 'staff@example.com' }).first()
    expect(owner).not.toBeNull()
    expect(staff).not.toBeNull()

    expect(
      await Membership.where({ userId: owner!.id, role: 'owner' }).count(),
    ).toBe(2)
    expect(
      await Membership.where({ userId: staff!.id, role: 'staff' }).count(),
    ).toBe(1)

    // Re-running keeps existing accounts and memberships without printing passwords again.
    logSpy.mockClear()
    await SampleStoresJob.seedAccounts()
    expect(logSpy).not.toHaveBeenCalled()
    expect(await User.count()).toBe(2)
    expect(await Membership.count()).toBe(3)
  } finally {
    vi.restoreAllMocks()
  }
})
