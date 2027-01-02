import { env } from 'cloudflare:workers'
import { afterEach, expect, test } from 'vitest'
import { createStore, type TestStore } from '../support/store_helper.js'

const buyer = {
  customerName: 'Demo Buyer',
  customerEmail: 'buyer@example.com',
  shippingAddress: '10 Sample Lane',
}

afterEach(() => {
  delete env.ADMIN_OPEN
})

test('duplicate checkout submissions return the same order and decrement stock once', async () => {
  const store = await createStore({ slug: 'quarrel' })
  const { productId, price, cartId, cartToken } = await runInObject(
    Store,
    store.id,
    async () => {
      const product = await ProductFactory.create()
      const cart = await CartFactory.create()
      await CartItemFactory.create({ cartId: cart.id, productId: product.id })
      return {
        productId: product.id,
        price: product.price,
        cartId: cart.id,
        cartToken: cart.token,
      }
    },
  )
  const options = {
    headers: { cookie: `piston_cart_${store.id}=${cartToken}` },
  }
  const submit = () =>
    request.post(
      '/stores/quarrel/checkout',
      { ...buyer, totalPrice: price, currency: store.currency },
      options,
    )

  const responses = await Promise.all([submit(), submit()])
  responses.push(await submit())

  const state = await runInObject(Store, store.id, async () => {
    const order = await Order.where({ cartId }).first()
    return {
      orderToken: order?.token,
      orderCount: await Order.count(),
      orderItemCount: await OrderItem.count(),
      stock: (await Product.find(productId)).stock,
    }
  })

  expect(state.orderToken).toBeTruthy()
  for (const response of responses) {
    assertRedirect(response, `/stores/quarrel/orders/${state.orderToken}`, 303)
    expect(response.headers.get('set-cookie')).toContain('Max-Age=0')
  }
  expect(state.orderCount).toBe(1)
  expect(state.orderItemCount).toBe(1)
  expect(state.stock).toBe(9)
})

test('concurrent checkouts number orders independently in each store', async () => {
  const quarrel = await createStore({ slug: 'quarrel' })
  const selvedge = await createStore({ slug: 'selvedge' })

  async function checkout(store: TestStore) {
    const { price, cartToken } = await runInObject(
      Store,
      store.id,
      async () => {
        const product = await ProductFactory.create()
        const cart = await CartFactory.create()
        await CartItemFactory.create({ cartId: cart.id, productId: product.id })
        return { price: product.price, cartToken: cart.token }
      },
    )

    return request.post(
      `/stores/${store.slug}/checkout`,
      { ...buyer, totalPrice: price, currency: store.currency },
      { headers: { cookie: `piston_cart_${store.id}=${cartToken}` } },
    )
  }

  const responses = await Promise.all([
    checkout(quarrel),
    checkout(quarrel),
    checkout(selvedge),
  ])
  expect(responses.map((response) => response.status)).toEqual([303, 303, 303])

  const quarrelNumbers = await runInObject(Store, quarrel.id, async () =>
    (await Order.order('orderNumber')).map((order) => order.orderNumber),
  )
  const selvedgeNumbers = await runInObject(Store, selvedge.id, async () =>
    (await Order.order('orderNumber')).map((order) => order.orderNumber),
  )
  expect([...quarrelNumbers, ...selvedgeNumbers]).toEqual([
    'QUA-1001',
    'QUA-1002',
    'SEL-1001',
  ])
})

test('a 121-item cart can be checked out, viewed and cancelled twice without duplicating stock', async () => {
  env.ADMIN_OPEN = 'true'
  const store = await createStore({ slug: 'quarrel' })
  const { cartToken, totalPrice } = await runInObject(
    Store,
    store.id,
    async () => {
      const cart = await CartFactory.create()
      let total = 0

      for (let index = 0; index < 121; index++) {
        const product = await ProductFactory.create()
        await CartItemFactory.create({ cartId: cart.id, productId: product.id })
        total += product.price
      }

      return { cartToken: cart.token, totalPrice: total }
    },
  )

  const options = {
    headers: { cookie: `piston_cart_${store.id}=${cartToken}` },
  }
  expect(
    (await request.get('/stores/quarrel/cart', undefined, options)).status,
  ).toBe(200)
  const response = await request.post(
    '/stores/quarrel/checkout',
    { ...buyer, totalPrice, currency: store.currency },
    options,
  )
  expect(response.status).toBe(303)

  const placed = await runInObject(Store, store.id, async () => {
    const order = await Order.first()
    return {
      orderId: order?.id,
      orderToken: order?.token,
      orderItemCount: await OrderItem.count(),
      stockNineCount: await Product.where({ stock: 9 }).count(),
    }
  })
  expect(placed.orderItemCount).toBe(121)
  expect(placed.stockNineCount).toBe(121)
  expect(placed.orderId).toBeTruthy()
  expect(
    (await request.get(`/stores/quarrel/orders/${placed.orderToken}`)).status,
  ).toBe(200)

  const cancel = () =>
    request.post(`/admin/quarrel/orders/${placed.orderId}`, {
      _method: 'PATCH',
      status: 'cancelled',
    })
  const cancellations = await Promise.all([cancel(), cancel()])
  expect(cancellations.map((result) => result.status)).toEqual([303, 303])

  const afterCancel = await runInObject(Store, store.id, async () => ({
    stockTenCount: await Product.where({ stock: 10 }).count(),
    status: (await Order.find(placed.orderId!)).status,
  }))
  expect(afterCancel.stockTenCount).toBe(121)
  expect(afterCancel.status).toBe('cancelled')
  assertNotEnqueued(PublishListingJob)
})
