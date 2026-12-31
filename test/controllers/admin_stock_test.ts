import { env } from 'cloudflare:workers'
import { afterEach, expect, test, vi } from 'vitest'

afterEach(() => {
  delete env.ADMIN_OPEN
})

test('saving an earlier stock edit applies only the difference after a sale', async () => {
  env.ADMIN_OPEN = 'true'
  const store = await StoreFactory.create({ slug: 'quarrel' })
  const product = await ProductFactory.create({ storeId: store.id, stock: 10 })
  const editPath = `/admin/quarrel/products/${product.id}/edit`
  const updatePath = `/admin/quarrel/products/${product.id}`
  const page = await (await request.get(editPath)).text()
  expect(page).toContain('name="stockBefore" value="10"')

  const cart = await CartFactory.create({ storeId: store.id })
  await CartItemFactory.create({ cartId: cart.id, productId: product.id })
  const checkout = await request.post(
    '/stores/quarrel/checkout',
    {
      totalPrice: product.price,
      customerName: 'Demo Buyer',
      customerEmail: 'buyer@example.com',
      shippingAddress: '10 Sample Lane',
    },
    { headers: { cookie: `piston_cart_${store.id}=${cart.token}` } },
  )
  expect(checkout.status).toBe(303)

  const unchanged = await request.post(updatePath, {
    _method: 'PATCH',
    stockBefore: 10,
    stock: 10,
    name: 'Renamed tile',
  })
  assertRedirect(unchanged, editPath, 303)
  expect((await product.reload()).stock).toBe(9)

  const conflict = await request.post(updatePath, {
    _method: 'PATCH',
    stockBefore: 10,
    stock: 0,
    name: 'Should not save',
  })
  await assertInvalid(conflict, 'stock', 'Stock changed.')
  expect(await conflict.text()).toContain('name="stockBefore" value="10"')
  expect(await product.reload()).toMatchObject({
    stock: 9,
    name: 'Renamed tile',
  })

  const adjustment = await request.post(updatePath, {
    _method: 'PATCH',
    stockBefore: 10,
    stock: 13,
  })
  assertRedirect(adjustment, editPath, 303)
  expect((await product.reload()).stock).toBe(12)
})

test('packing from an earlier read cannot reopen a cancelled order', async () => {
  env.ADMIN_OPEN = 'true'
  const store = await StoreFactory.create({ slug: 'quarrel' })
  const order = await OrderFactory.create({ storeId: store.id })
  const product = await ProductFactory.create({ storeId: store.id, stock: 3 })
  await OrderItemFactory.create({
    orderId: order.id,
    productId: product.id,
    quantity: 2,
  })

  const query = Order.where({ storeId: store.id })
  const queryPrototype = Object.getPrototypeOf(query) as typeof query
  const find = queryPrototype.find
  const read = Promise.withResolvers<void>()
  const resume = Promise.withResolvers<void>()
  const paused = vi
    .spyOn(queryPrototype, 'find')
    .mockImplementationOnce(async function (this: typeof query, id) {
      const snapshot = await find.call(this, id)
      read.resolve()
      await resume.promise
      return snapshot
    })

  const path = `/admin/quarrel/orders/${order.id}`
  const packing = request.post(path, { _method: 'PATCH', status: 'packed' })

  try {
    await Promise.race([
      read.promise,
      packing.then(() => {
        throw new Error('Packing finished before the order read was paused')
      }),
    ])
    const cancelled = await request.post(path, {
      _method: 'PATCH',
      status: 'cancelled',
    })
    assertRedirect(cancelled, path, 303)
  } finally {
    resume.resolve()
    paused.mockRestore()
  }

  const response = await packing
  expect(response.status).toBe(422)
  expect((await order.reload()).status).toBe('cancelled')
  expect((await product.reload()).stock).toBe(5)
})

test('an invalid product change does not commit its stock adjustment', async () => {
  env.ADMIN_OPEN = 'true'
  const store = await StoreFactory.create({ slug: 'quarrel' })
  const product = await ProductFactory.create({ storeId: store.id, stock: 10 })
  const other = await ProductFactory.create({ storeId: store.id })

  const response = await request.post(`/admin/quarrel/products/${product.id}`, {
    _method: 'PATCH',
    slug: other.slug,
    stockBefore: 10,
    stock: 14,
  })

  await assertInvalid(response, 'slug', 'Already taken')
  expect((await product.reload()).stock).toBe(10)
})
