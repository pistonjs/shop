import { expect, test } from 'vitest'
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
