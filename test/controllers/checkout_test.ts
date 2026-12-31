import { expect, test } from 'vitest'

function extractCookiePair(response: Response): string {
  const header = response.headers.get('set-cookie')
  expect(header).toBeTruthy()
  return header!.split(';', 1)[0]!
}

test('checkout happy path copies product details, decrements stock and opens an unguessable order page', async () => {
  const store = await StoreFactory.create({ slug: 'quarrel', currency: 'EUR' })
  const product = await ProductFactory.create({
    storeId: store.id,
    name: 'Ochre Lozenge',
    slug: 'ochre-lozenge',
    price: 4800,
    stock: 4,
    status: 'active',
  })

  const add = await request.post('/stores/quarrel/cart/items', {
    productId: product.id,
    quantity: 2,
  })
  const cookie = extractCookiePair(add)

  const checkout = await request.post(
    '/stores/quarrel/checkout',
    {
      customerName: 'Hannah Lind',
      customerEmail: 'Hannah@Example.com',
      shippingAddress: '14 Canal Street, Bristol BS1 4AA',
    },
    { headers: { cookie } },
  )

  const order = await Order.first()
  expect(order).not.toBeNull()
  expect(order!.token.length).toBeGreaterThanOrEqual(32)
  expect(order!.totalPrice).toBe(9600)
  expect(order!.customerEmail).toBe('hannah@example.com')

  assertRedirect(checkout, `/stores/quarrel/orders/${order!.token}`, 303)

  // Stock went down atomically and cart was cleared.
  expect((await product.reload()).stock).toBe(2)
  expect(await CartItem.count()).toBe(0)

  // Changing the product afterwards does not alter the order snapshot.
  await product.update({ name: 'Renamed Tile', price: 9900 })

  const orderResponse = await request.get(
    `/stores/quarrel/orders/${order!.token}`,
  )
  const orderPage = await orderResponse.text()

  expect(orderResponse.status).toBe(200)
  expect(orderPage).toContain(order!.orderNumber)
  expect(orderPage).toContain('No payment was taken')
  expect(orderPage).toContain('Ochre Lozenge')
  expect(orderPage).toContain('€48.00')
  expect(orderPage).toContain('€96.00')
  expect(orderPage).not.toContain('Renamed Tile')

  // Guessing a bad order token returns 404.
  const badOrder = await request.get('/stores/quarrel/orders/not-a-real-token')
  expect(badOrder.status).toBe(404)
})

test('invalid checkout returns 422 with field errors, keeps stock and creates no order', async () => {
  const store = await StoreFactory.create({ slug: 'quarrel' })
  const product = await ProductFactory.create({
    storeId: store.id,
    stock: 3,
    status: 'active',
  })

  const add = await request.post('/stores/quarrel/cart/items', {
    productId: product.id,
    quantity: 1,
  })
  const cookie = extractCookiePair(add)

  const response = await request.post(
    '/stores/quarrel/checkout',
    {
      customerName: ' ',
      customerEmail: 'not-an-email',
      shippingAddress: '123',
    },
    { headers: { cookie } },
  )

  await assertInvalid(response, 'customerName', 'Required')
  await assertInvalid(response, 'customerEmail', 'Must be an email address')
  await assertInvalid(
    response,
    'shippingAddress',
    'Enter a full shipping address',
  )

  const page = await response.text()
  expect(page).toContain('value="not-an-email"')
  expect(await Order.count()).toBe(0)
  expect((await product.reload()).stock).toBe(3)
  expect(await CartItem.count()).toBe(1)
})

test('two visitors buying the last piece simultaneously only lets one order succeed', async () => {
  const store = await StoreFactory.create({ slug: 'quarrel' })
  const product = await ProductFactory.create({
    storeId: store.id,
    name: 'Harbour Scale',
    slug: 'harbour-scale',
    price: 6400,
    stock: 1,
    status: 'active',
  })

  const addA = await request.post('/stores/quarrel/cart/items', {
    productId: product.id,
    quantity: 1,
  })
  const addB = await request.post('/stores/quarrel/cart/items', {
    productId: product.id,
    quantity: 1,
  })

  const cookieA = extractCookiePair(addA)
  const cookieB = extractCookiePair(addB)

  const [resA, resB] = await Promise.all([
    request.post(
      '/stores/quarrel/checkout',
      {
        customerName: 'First Buyer',
        customerEmail: 'first@example.com',
        shippingAddress: '10 Dock Road, Bristol BS1 5AA',
      },
      { headers: { cookie: cookieA } },
    ),
    request.post(
      '/stores/quarrel/checkout',
      {
        customerName: 'Second Buyer',
        customerEmail: 'second@example.com',
        shippingAddress: '20 Dock Road, Bristol BS1 5AA',
      },
      { headers: { cookie: cookieB } },
    ),
  ])

  const statuses = [resA.status, resB.status].sort((a, b) => a - b)
  expect(statuses).toEqual([303, 422])

  const failed = resA.status === 422 ? resA : resB
  expect(await failed.text()).toContain('Harbour Scale is out of stock.')

  expect((await product.reload()).stock).toBe(0)
  expect(await Order.count()).toBe(1)
  expect(await OrderItem.count()).toBe(1)
})
