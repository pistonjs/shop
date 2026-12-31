import { env } from 'cloudflare:workers'
import { afterEach, expect, test } from 'vitest'

const buyer = {
  customerName: 'Demo Buyer',
  customerEmail: 'buyer@example.com',
  shippingAddress: '10 Sample Lane',
}

afterEach(() => {
  delete env.ADMIN_OPEN
})

test('duplicate checkout submissions return the same order and decrement stock once', async () => {
  const store = await StoreFactory.create({ slug: 'quarrel' })
  const product = await ProductFactory.create({ storeId: store.id })
  const cart = await CartFactory.create({ storeId: store.id })
  await CartItemFactory.create({ cartId: cart.id, productId: product.id })
  const options = {
    headers: { cookie: `piston_cart_${store.id}=${cart.token}` },
  }
  const submit = () =>
    request.post(
      '/stores/quarrel/checkout',
      { ...buyer, totalPrice: product.price, currency: store.currency },
      options,
    )

  const responses = await Promise.all([submit(), submit()])
  responses.push(await submit())

  const order = await Order.where({ cartId: cart.id }).first()
  expect(order).not.toBeNull()
  for (const response of responses) {
    assertRedirect(response, `/stores/quarrel/orders/${order!.token}`, 303)
    expect(response.headers.get('set-cookie')).toContain('Max-Age=0')
  }
  expect(await Order.count()).toBe(1)
  expect(await OrderItem.count()).toBe(1)
  expect((await product.reload()).stock).toBe(9)
})

test('concurrent checkouts number orders independently in each store', async () => {
  const quarrel = await StoreFactory.create({ slug: 'quarrel' })
  const selvedge = await StoreFactory.create({ slug: 'selvedge' })

  async function checkout(store: Store) {
    const product = await ProductFactory.create({ storeId: store.id })
    const cart = await CartFactory.create({ storeId: store.id })
    await CartItemFactory.create({ cartId: cart.id, productId: product.id })

    return request.post(
      `/stores/${store.slug}/checkout`,
      { ...buyer, totalPrice: product.price, currency: store.currency },
      { headers: { cookie: `piston_cart_${store.id}=${cart.token}` } },
    )
  }

  const responses = await Promise.all([
    checkout(quarrel),
    checkout(quarrel),
    checkout(selvedge),
  ])
  expect(responses.map((response) => response.status)).toEqual([303, 303, 303])
  const orders = await Order.order('orderNumber')
  expect(orders.map((order) => order.orderNumber)).toEqual([
    'QUA-1001',
    'QUA-1002',
    'SEL-1001',
  ])
})

test('a 121-item cart can be checked out, viewed and cancelled twice without duplicating stock', async () => {
  env.ADMIN_OPEN = 'true'
  const store = await StoreFactory.create({ slug: 'quarrel' })
  const cart = await CartFactory.create({ storeId: store.id })
  let totalPrice = 0

  for (let index = 0; index < 121; index++) {
    const product = await ProductFactory.create({ storeId: store.id })
    await CartItemFactory.create({ cartId: cart.id, productId: product.id })
    totalPrice += product.price
  }

  const options = {
    headers: { cookie: `piston_cart_${store.id}=${cart.token}` },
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
  expect(await OrderItem.count()).toBe(121)
  expect(await Product.where({ stock: 9 }).count()).toBe(121)
  const order = await Order.first()
  expect(order).not.toBeNull()
  expect(
    (await request.get(`/stores/quarrel/orders/${order!.token}`)).status,
  ).toBe(200)

  const cancel = () =>
    request.post(`/admin/quarrel/orders/${order!.id}`, {
      _method: 'PATCH',
      status: 'cancelled',
    })
  const cancellations = await Promise.all([cancel(), cancel()])
  expect(cancellations.map((result) => result.status)).toEqual([303, 303])
  expect(await Product.where({ stock: 10 }).count()).toBe(121)
  expect((await order!.reload()).status).toBe('cancelled')
})
