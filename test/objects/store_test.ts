import { expect, test } from 'vitest'
import { type StoreSeed } from '../../app/objects/store.js'
import { createStore } from '../support/store_helper.js'

test('Store runs in its Durable Object and enforces unique slugs', async () => {
  const store = await createStore({
    name: 'Quarrel',
    slug: 'quarrel',
    currency: 'EUR',
    accentColor: '#1D4E4F',
  })

  expect(store.accentColor).toBe('#1d4e4f')

  const current = await runInObject(Store, store.id, (object) => ({
    isInstance: object instanceof Store,
    sameObject: Store.current() === object,
    id: Store.current().id,
  }))
  expect(current).toEqual({ isInstance: true, sameObject: true, id: store.id })

  const found = await Store.findBy({ slug: 'quarrel' })
  expect(found.id).toBe(store.id)

  await expect(Store.create({ slug: 'quarrel' })).rejects.toMatchObject({
    name: 'RecordInvalid',
    errors: { slug: ['Already taken'] },
  })
})

test('two stores cannot see each other rows', async () => {
  const quarrel = await createStore({ slug: 'quarrel' })
  const selvedge = await createStore({ slug: 'selvedge' })

  await runInObject(Store, quarrel.id, async () => {
    const category = await CategoryFactory.create({ slug: 'floor-tiles' })
    await ProductFactory.create({
      categoryId: category.id,
      slug: 'ochre-lozenge',
      name: 'Ochre Lozenge',
    })
    await OrderFactory.create({ orderNumber: 'QUA-1001' })
  })

  await runInObject(Store, selvedge.id, async () => {
    expect(await Category.count()).toBe(0)
    expect(await Product.count()).toBe(0)
    expect(await Order.count()).toBe(0)

    await ProductFactory.create({
      slug: 'ochre-lozenge',
      name: 'Selvedge Cloth',
    })
    expect(await Product.count()).toBe(1)
  })

  await runInObject(Store, quarrel.id, async () => {
    const products = await Product.order('id')
    expect(products.map((product) => product.name)).toEqual(['Ochre Lozenge'])
  })
})

test('an unknown store answers 404 without creating an object', async () => {
  const response = await request.get('/stores/does-not-exist')
  expect(response.status).toBe(404)
  expect(await RegisteredObject.count()).toBe(0)
  expect(await StoreListing.count()).toBe(0)
})

test('object SQL guards reject duplicate cart lines and negative stock', async () => {
  const store = await createStore({ slug: 'quarrel' })

  await runInObject(Store, store.id, async (object) => {
    const cart = await CartFactory.create()
    const product = await ProductFactory.create({ stock: 2 })
    await CartItemFactory.create({ cartId: cart.id, productId: product.id })

    await expect(
      CartItemFactory.create({ cartId: cart.id, productId: product.id }),
    ).rejects.toThrow(RecordInvalid)

    expect(() =>
      object.ctx.storage.sql.exec(
        'UPDATE products SET stock = -1 WHERE id = ?',
        product.id,
      ),
    ).toThrow('Insufficient stock')
  })
})

test('seeding resumes after a rollback or a missing listing and preserves completed data', async () => {
  const store = await Store.create({ slug: 'quarrel' })
  const order = {
    orderNumber: 'QUA-1001',
    status: 'packed',
    customerName: 'Sample Buyer',
    customerEmail: 'buyer@example.com',
    shippingAddress: '10 Sample Lane',
  } as const
  const seed: StoreSeed = {
    name: 'Quarrel',
    tagline: 'Glazed ceramic tiles.',
    currency: 'EUR',
    accentColor: '#1d4e4f',
    categories: [{ slug: 'floor-tiles', name: 'Floor tiles' }],
    products: [
      {
        slug: 'lozenge',
        categorySlug: 'floor-tiles',
        name: 'Ochre Lozenge',
        description: 'A ceramic tile.',
        price: 4800,
        stock: 4,
        status: 'active',
        patternColor1: '#f2eadf',
        patternColor2: '#b55d2c',
      },
    ],
    orders: [{ ...order, items: [{ productSlug: 'lozenge', quantity: 1 }] }],
  }
  const counts = () =>
    runInObject(Store, store.id, async () => [
      await StoreProfile.count(),
      await Category.count(),
      await Product.count(),
      await Cart.count(),
      await Order.count(),
      await OrderItem.count(),
    ])

  await runInObject(Store, store.id, async (object) => {
    await expect(
      object.seed({
        ...seed,
        orders: [
          { ...order, items: [{ productSlug: 'missing', quantity: 1 }] },
        ],
      }),
    ).rejects.toThrow('Unknown seed product: missing')
  })
  expect(await counts()).toEqual([0, 0, 0, 0, 0, 0])

  await store.seed(seed)
  expect(await counts()).toEqual([1, 1, 1, 1, 1, 1])
  const listing = await StoreListing.where({ objectId: store.id }).first()
  if (!listing) throw new Error('The store has no listing after seeding')
  await listing.destroy()

  await runInObject(Store, store.id, async () => {
    const product = await Product.first()
    if (!product) throw new Error('The store has no product after seeding')
    await product.update({ stock: 2 })
  })
  await store.seed(seed)
  const restored = await StoreListing.where({ objectId: store.id }).first()
  expect(restored).toMatchObject({ name: 'Quarrel', productCount: 1 })

  await store.seed(seed)
  expect(await counts()).toEqual([1, 1, 1, 1, 1, 1])
  expect(
    await runInObject(
      Store,
      store.id,
      async () => (await Product.first())?.stock,
    ),
  ).toBe(2)
  expect(
    (await StoreListing.where({ objectId: store.id }).first())?.toJSON(),
  ).toEqual(restored?.toJSON())
})

test('the seed script finishes a store already registered by an earlier run', async () => {
  const quarrel = await Store.create({ slug: 'quarrel' })

  await import('../../db/seeds.js')

  expect((await Store.findBy({ slug: 'quarrel' })).id).toBe(quarrel.id)
  const selvedge = await Store.findBy({ slug: 'selvedge' })
  const listings = await StoreListing.order('name')
  expect(listings).toMatchObject([
    { objectId: quarrel.id, name: 'Quarrel' },
    { objectId: selvedge.id, name: 'Selvedge' },
  ])
})
