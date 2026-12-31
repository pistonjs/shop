import { expect, test } from 'vitest'

const buyer = {
  customerName: 'Hannah Lind',
  customerEmail: 'Hannah@Example.com',
  shippingAddress: '14 Canal Street, Bristol BS1 4AA',
}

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
      ...buyer,
      totalPrice: 9600,
      currency: store.currency,
    },
    { headers: { cookie } },
  )

  const order = await Order.first()
  expect(order).not.toBeNull()
  expect(order!.token.length).toBeGreaterThanOrEqual(32)
  expect(order!.totalPrice).toBe(9600)
  expect(order!.customerEmail).toBe('hannah@example.com')

  assertRedirect(checkout, `/stores/quarrel/orders/${order!.token}`, 303)

  expect(order!.orderNumber).toBe('QUA-1001')
  expect((await product.reload()).stock).toBe(2)
  expect(checkout.headers.get('set-cookie')).toContain('Max-Age=0')
  const closedCart = await request.get('/stores/quarrel/cart', undefined, {
    headers: { cookie },
  })
  expect(await closedCart.text()).toContain('Your cart is empty')

  const nextAdd = await request.post(
    '/stores/quarrel/cart/items',
    { productId: product.id, quantity: 1 },
    { headers: { cookie } },
  )
  assertRedirect(nextAdd, '/stores/quarrel/cart', 303)
  expect(extractCookiePair(nextAdd)).not.toBe(cookie)
  expect(await Cart.count()).toBe(2)

  // Changing the product afterwards does not alter the order snapshot.
  await product.update({ name: 'Renamed Tile', price: 9900 })

  const orderResponse = await request.get(
    `/stores/quarrel/orders/${order!.token}`,
  )
  const orderPage = await orderResponse.text()

  expect(orderResponse.status).toBe(200)
  expect(orderResponse.headers.get('cache-control')).toBe('private, no-store')
  expect(orderResponse.headers.get('referrer-policy')).toBe('no-referrer')
  expect(orderPage).not.toContain('hannah@example.com')
  expect(orderPage).not.toContain(buyer.shippingAddress)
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
      totalPrice: product.price,
      currency: store.currency,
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
        totalPrice: product.price,
        currency: store.currency,
        customerName: 'First Buyer',
        customerEmail: 'first@example.com',
        shippingAddress: '10 Dock Road, Bristol BS1 5AA',
      },
      { headers: { cookie: cookieA } },
    ),
    request.post(
      '/stores/quarrel/checkout',
      {
        totalPrice: product.price,
        currency: store.currency,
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

test('checkout asks the visitor to confirm a new total after a price or quantity change', async () => {
  const store = await StoreFactory.create({ slug: 'quarrel', currency: 'EUR' })
  const product = await ProductFactory.create({
    storeId: store.id,
    price: 2500,
  })
  const cart = await CartFactory.create({ storeId: store.id })
  const item = await CartItemFactory.create({
    cartId: cart.id,
    productId: product.id,
  })
  const options = {
    headers: { cookie: `piston_cart_${store.id}=${cart.token}` },
  }
  const path = '/stores/quarrel/checkout'

  const shown = await request.get(path, undefined, options)
  expect(await shown.text()).toContain('name="totalPrice" value="2500"')
  await product.update({ name: 'New tile name', price: 2600 })

  const oldPrice = await request.post(
    path,
    { ...buyer, totalPrice: 2500, currency: store.currency },
    options,
  )
  expect(oldPrice.status).toBe(422)
  const pricePage = await oldPrice.text()
  expect(pricePage).toContain('The price changed.')
  expect(pricePage).toContain('name="totalPrice" value="2600"')
  expect(pricePage).toContain('€26.00')
  expect(pricePage).toContain(buyer.customerName)
  expect(await Order.count()).toBe(0)
  expect((await product.reload()).stock).toBe(10)

  await item.update({ quantity: 2 })
  const oldQuantity = await request.post(
    path,
    { ...buyer, totalPrice: 2600, currency: store.currency },
    options,
  )
  expect(oldQuantity.status).toBe(422)
  expect(await oldQuantity.text()).toContain('name="totalPrice" value="5200"')
  expect(await OrderItem.count()).toBe(0)
  expect(await CartItem.count()).toBe(1)

  const response = await request.post(
    path,
    { ...buyer, totalPrice: 5200, currency: store.currency },
    options,
  )
  expect(response.status).toBe(303)
  expect(await Order.first()).toMatchObject({ totalPrice: 5200 })
  expect(await OrderItem.first()).toMatchObject({
    productName: 'New tile name',
    unitPrice: 2600,
    quantity: 2,
    lineTotal: 5200,
  })
  expect((await product.reload()).stock).toBe(8)
})

test('archiving one product rolls back checkout for every item in the cart', async () => {
  const store = await StoreFactory.create({ slug: 'quarrel' })
  const cart = await CartFactory.create({ storeId: store.id })
  const active = await ProductFactory.create({ storeId: store.id })
  const archived = await ProductFactory.create({ storeId: store.id })
  for (const product of [active, archived]) {
    await CartItemFactory.create({ cartId: cart.id, productId: product.id })
  }

  const options = {
    headers: { cookie: `piston_cart_${store.id}=${cart.token}` },
  }
  const path = '/stores/quarrel/checkout'
  expect((await request.get(path, undefined, options)).status).toBe(200)
  await archived.update({ status: 'archived' })

  const response = await request.post(
    path,
    {
      ...buyer,
      totalPrice: active.price + archived.price,
      currency: store.currency,
    },
    options,
  )

  expect(response.status).toBe(422)
  expect(await response.text()).toContain(
    `${archived.name} is no longer available.`,
  )
  expect(await Order.count()).toBe(0)
  expect(await OrderItem.count()).toBe(0)
  expect(await CartItem.count()).toBe(2)
  expect((await active.reload()).stock).toBe(10)
  expect((await archived.reload()).stock).toBe(10)
})

test('checkout asks the visitor to confirm a new currency even when the total is unchanged', async () => {
  const store = await StoreFactory.create({ slug: 'quarrel', currency: 'EUR' })
  const product = await ProductFactory.create({ storeId: store.id })
  const cart = await CartFactory.create({ storeId: store.id })
  await CartItemFactory.create({ cartId: cart.id, productId: product.id })
  const options = {
    headers: { cookie: `piston_cart_${store.id}=${cart.token}` },
  }
  const path = '/stores/quarrel/checkout'
  const original = { ...buyer, totalPrice: product.price, currency: 'EUR' }

  const page = await request.get(path, undefined, options)
  expect(await page.text()).toContain('name="currency" value="EUR"')
  await store.update({ currency: 'GBP' })

  const rejected = await request.post(path, original, options)
  expect(rejected.status).toBe(422)
  const updatedPage = await rejected.text()
  expect(updatedPage).toContain('The price changed.')
  expect(updatedPage).toContain('name="currency" value="GBP"')
  expect(updatedPage).toContain('£25.00')
  expect(await Order.count()).toBe(0)
  expect((await product.reload()).stock).toBe(10)

  const accepted = await request.post(
    path,
    { ...original, currency: 'GBP' },
    options,
  )
  expect(accepted.status).toBe(303)
  expect(await Order.first()).toMatchObject({
    currency: 'GBP',
    totalPrice: product.price,
  })
  expect((await product.reload()).stock).toBe(9)
})
