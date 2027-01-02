import { expect, test } from 'vitest'
import { createStore } from '../support/store_helper.js'
import { signInAsOwner } from '../support/store_access.js'

test('saving an earlier stock edit applies only the difference after a sale', async () => {
  const store = await createStore({ slug: 'quarrel' })
  const admin = await signInAsOwner(store)
  const { productId, price, cartToken } = await runInObject(
    Store,
    store.id,
    async () => {
      const product = await ProductFactory.create({ stock: 10 })
      const cart = await CartFactory.create()
      await CartItemFactory.create({ cartId: cart.id, productId: product.id })
      return {
        productId: product.id,
        price: product.price,
        cartToken: cart.token,
      }
    },
  )

  const editPath = `/admin/quarrel/products/${productId}/edit`
  const updatePath = `/admin/quarrel/products/${productId}`
  const edit = await admin.get(editPath, { stockBefore: 999 })
  expect(edit.status).toBe(200)
  expect(await edit.text()).toContain('name="stockBefore" value="10"')

  const checkout = await request.post(
    '/stores/quarrel/checkout',
    {
      totalPrice: price,
      currency: store.currency,
      customerName: 'Demo Buyer',
      customerEmail: 'buyer@example.com',
      shippingAddress: '10 Sample Lane',
    },
    { headers: { cookie: `piston_cart_${store.id}=${cartToken}` } },
  )
  expect(checkout.status).toBe(303)

  const unchanged = await admin.post(updatePath, {
    _method: 'PATCH',
    stockBefore: 10,
    stock: 10,
    name: 'Renamed tile',
  })
  assertRedirect(unchanged, editPath, 303)
  expect(
    await runInObject(
      Store,
      store.id,
      async () => (await Product.find(productId)).stock,
    ),
  ).toBe(9)

  const conflict = await admin.post(updatePath, {
    _method: 'PATCH',
    stockBefore: 10,
    stock: 0,
    name: 'Should not save',
  })
  await assertInvalid(
    conflict,
    'stock',
    'Stock changed. Current stock is 9. Enter the new stock.',
  )
  const conflictPage = await conflict.text()
  expect(conflictPage).toContain('name="stockBefore" value="9"')
  expect(conflictPage).toMatch(/<input[^>]*name="stock"[^>]*value=""/)
  expect(
    await runInObject(Store, store.id, async () => {
      const product = await Product.find(productId)
      return { stock: product.stock, name: product.name }
    }),
  ).toMatchObject({ stock: 9, name: 'Renamed tile' })

  const adjustment = await admin.post(updatePath, {
    _method: 'PATCH',
    stockBefore: 9,
    stock: 12,
  })
  assertRedirect(adjustment, editPath, 303)
  expect(
    await runInObject(
      Store,
      store.id,
      async () => (await Product.find(productId)).stock,
    ),
  ).toBe(12)
})

test('packing from an earlier read cannot reopen a cancelled order', async () => {
  const store = await createStore({ slug: 'quarrel' })
  const admin = await signInAsOwner(store)
  const { orderId, productId } = await runInObject(
    Store,
    store.id,
    async () => {
      const order = await OrderFactory.create()
      const product = await ProductFactory.create({ stock: 3 })
      await OrderItemFactory.create({
        orderId: order.id,
        productId: product.id,
        quantity: 2,
      })
      return { orderId: order.id, productId: product.id }
    },
  )

  const path = `/admin/quarrel/orders/${orderId}`
  // Open the order page before cancellation, then cancel, then submit the stale form.
  const page = await admin.get(path)
  expect(page.status).toBe(200)
  expect(await page.text()).toContain('Update status')

  const cancelled = await admin.post(path, {
    _method: 'PATCH',
    status: 'cancelled',
  })
  assertRedirect(cancelled, path, 303)

  const packing = await admin.post(path, {
    _method: 'PATCH',
    status: 'packed',
  })
  expect(packing.status).toBe(422)
  expect(await packing.text()).toContain('Cancelled orders cannot be reopened')
  expect(
    await runInObject(Store, store.id, async () => ({
      status: (await Order.find(orderId)).status,
      stock: (await Product.find(productId)).stock,
    })),
  ).toEqual({ status: 'cancelled', stock: 5 })

  // Concurrent cancel and pack requests on a fresh order never leave stock returned on a non-cancelled order.
  const second = await runInObject(Store, store.id, async () => {
    const order = await OrderFactory.create()
    const product = await ProductFactory.create({ stock: 3 })
    await OrderItemFactory.create({
      orderId: order.id,
      productId: product.id,
      quantity: 2,
    })
    return { orderId: order.id, productId: product.id }
  })
  const secondPath = `/admin/quarrel/orders/${second.orderId}`
  const [packRes, cancelRes] = await Promise.all([
    admin.post(secondPath, { _method: 'PATCH', status: 'packed' }),
    admin.post(secondPath, { _method: 'PATCH', status: 'cancelled' }),
  ])
  await packRes.text()
  await cancelRes.text()
  expect([303, 422]).toContain(packRes.status)
  expect(cancelRes.status).toBe(303)
  expect(
    await runInObject(Store, store.id, async () => ({
      status: (await Order.find(second.orderId)).status,
      stock: (await Product.find(second.productId)).stock,
    })),
  ).toEqual({ status: 'cancelled', stock: 5 })
})

test('an invalid product change does not commit its stock adjustment', async () => {
  const store = await createStore({ slug: 'quarrel' })
  const admin = await signInAsOwner(store)
  const { productId, otherSlug } = await runInObject(
    Store,
    store.id,
    async () => {
      const product = await ProductFactory.create({ stock: 9 })
      const other = await ProductFactory.create()
      return { productId: product.id, otherSlug: other.slug }
    },
  )

  const response = await admin.post(`/admin/quarrel/products/${productId}`, {
    _method: 'PATCH',
    slug: otherSlug,
    stockBefore: 10,
    stock: 14,
  })

  await assertInvalid(response, 'slug', 'Already taken')
  expect(await response.text()).toContain('name="stockBefore" value="10"')
  expect(
    await runInObject(
      Store,
      store.id,
      async () => (await Product.find(productId)).stock,
    ),
  ).toBe(9)
})

test('stock returned above the former maximum remains editable', async () => {
  const store = await createStore({ slug: 'quarrel' })
  const admin = await signInAsOwner(store)
  const { productId, orderId } = await runInObject(
    Store,
    store.id,
    async () => {
      const product = await ProductFactory.create({ stock: 1_000_000 })
      const order = await OrderFactory.create()
      await OrderItemFactory.create({
        orderId: order.id,
        productId: product.id,
        quantity: 2,
      })
      return { productId: product.id, orderId: order.id }
    },
  )

  const orderPath = `/admin/quarrel/orders/${orderId}`
  const cancel = await admin.post(orderPath, {
    _method: 'PATCH',
    status: 'cancelled',
  })
  assertRedirect(cancel, orderPath, 303)
  expect(
    await runInObject(
      Store,
      store.id,
      async () => (await Product.find(productId)).stock,
    ),
  ).toBe(1_000_002)

  const productPath = `/admin/quarrel/products/${productId}`
  const update = await admin.post(productPath, {
    _method: 'PATCH',
    stockBefore: 1_000_002,
    stock: 1_000_001,
    name: 'Adjusted tile',
  })
  assertRedirect(update, `${productPath}/edit`, 303)
  expect(
    await runInObject(Store, store.id, async () => {
      const product = await Product.find(productId)
      return { name: product.name, stock: product.stock }
    }),
  ).toMatchObject({
    name: 'Adjusted tile',
    stock: 1_000_001,
  })
})
