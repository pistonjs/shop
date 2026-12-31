import { expect, test } from 'vitest'

function extractCookiePair(response: Response): string {
  const header = response.headers.get('set-cookie')
  expect(header).toBeTruthy()
  return header!.split(';', 1)[0]!
}

test('adding, updating and removing cart items uses an HttpOnly SameSite=Lax cookie', async () => {
  const store = await StoreFactory.create({ slug: 'quarrel', currency: 'EUR' })
  const product = await ProductFactory.create({
    storeId: store.id,
    name: 'Ochre Lozenge',
    slug: 'ochre-lozenge',
    price: 4800,
    stock: 5,
    status: 'active',
  })

  const addResponse = await request.post('/stores/quarrel/cart/items', {
    productId: product.id,
    quantity: 2,
  })

  assertRedirect(addResponse, '/stores/quarrel/cart', 303)

  const setCookie = addResponse.headers.get('set-cookie') ?? ''
  expect(setCookie).toContain(`piston_cart_${store.id}=`)
  expect(setCookie).toContain('HttpOnly')
  expect(setCookie).toContain('SameSite=Lax')

  const cookie = extractCookiePair(addResponse)

  const cartPage = await (
    await request.get('/stores/quarrel/cart', undefined, {
      headers: { cookie },
    })
  ).text()

  expect(cartPage).toContain('Ochre Lozenge')
  expect(cartPage).toContain('€96.00')

  const cartItem = await CartItem.first()
  expect(cartItem?.quantity).toBe(2)

  const updateResponse = await request.post(
    `/stores/quarrel/cart/items/${cartItem!.id}`,
    { _method: 'PATCH', quantity: 3 },
    { headers: { cookie } },
  )
  assertRedirect(updateResponse, '/stores/quarrel/cart', 303)
  expect((await CartItem.find(cartItem!.id)).quantity).toBe(3)

  const tooManyResponse = await request.post(
    `/stores/quarrel/cart/items/${cartItem!.id}`,
    { _method: 'PATCH', quantity: 9 },
    { headers: { cookie } },
  )
  expect(tooManyResponse.status).toBe(422)
  expect(await tooManyResponse.text()).toContain('Only 5 in stock')

  const removeResponse = await request.post(
    `/stores/quarrel/cart/items/${cartItem!.id}`,
    { _method: 'DELETE' },
    { headers: { cookie } },
  )
  assertRedirect(removeResponse, '/stores/quarrel/cart', 303)
  expect(await CartItem.count()).toBe(0)
})

test('cart tokens are isolated between visitors and between stores', async () => {
  const quarrel = await StoreFactory.create({ slug: 'quarrel' })
  const selvedge = await StoreFactory.create({ slug: 'selvedge' })

  const tile = await ProductFactory.create({
    storeId: quarrel.id,
    name: 'Ochre Lozenge',
    slug: 'ochre-lozenge',
    stock: 5,
    status: 'active',
  })

  const cloth = await ProductFactory.create({
    storeId: selvedge.id,
    name: 'Indigo Ticking',
    slug: 'indigo-ticking',
    stock: 5,
    status: 'active',
  })

  const visitorAAdd = await request.post('/stores/quarrel/cart/items', {
    productId: tile.id,
    quantity: 1,
  })
  const cookieA = extractCookiePair(visitorAAdd)
  const tokenA = cookieA.split('=')[1]!
  const itemA = (await CartItem.where({ productId: tile.id }).first())!

  // Visitor B (no cookie) sees an empty cart and cannot modify Visitor A's item.
  const visitorBCart = await request.get('/stores/quarrel/cart')
  expect(await visitorBCart.text()).toContain('Your cart is empty')

  const visitorBUpdate = await request.post(
    `/stores/quarrel/cart/items/${itemA.id}`,
    { _method: 'PATCH', quantity: 4 },
  )
  expect(visitorBUpdate.status).toBe(404)

  // Visitor B with their own cart cookie still cannot touch Visitor A's item.
  const visitorBAdd = await request.post('/stores/quarrel/cart/items', {
    productId: tile.id,
    quantity: 1,
  })
  const cookieB = extractCookiePair(visitorBAdd)

  const crossVisitorDelete = await request.post(
    `/stores/quarrel/cart/items/${itemA.id}`,
    { _method: 'DELETE' },
    { headers: { cookie: cookieB } },
  )
  expect(crossVisitorDelete.status).toBe(404)
  expect(await CartItem.find(itemA.id)).toMatchObject({ quantity: 1 })

  // Store isolation: Quarrel's cookie does not populate Selvedge's cart, even if
  // copied into Selvedge's cookie name.
  const selvedgeWithQuarrelCookie = await request.get(
    '/stores/selvedge/cart',
    undefined,
    {
      headers: { cookie: `${cookieA}; piston_cart_${selvedge.id}=${tokenA}` },
    },
  )
  const selvedgePage = await selvedgeWithQuarrelCookie.text()
  expect(selvedgePage).toContain('Your cart is empty')
  expect(selvedgePage).not.toContain('Ochre Lozenge')

  // Adding a Selvedge item sets a separate cookie for Selvedge without affecting Quarrel.
  const selvedgeAdd = await request.post(
    '/stores/selvedge/cart/items',
    { productId: cloth.id, quantity: 2 },
    { headers: { cookie: cookieA } },
  )
  const selvedgeCookie = extractCookiePair(selvedgeAdd)
  expect(selvedgeCookie).toContain(`piston_cart_${selvedge.id}=`)
  expect(selvedgeCookie).not.toBe(cookieA)
})

test('adding past 99 reports the quantity limit even when stock is also too low', async () => {
  const store = await StoreFactory.create({ slug: 'quarrel' })
  const product = await ProductFactory.create({ storeId: store.id, stock: 95 })
  const add = await request.post('/stores/quarrel/cart/items', {
    productId: product.id,
    quantity: 90,
  })

  const response = await request.post(
    '/stores/quarrel/cart/items',
    { productId: product.id, quantity: 10 },
    { headers: { cookie: extractCookiePair(add) } },
  )

  expect(response.status).toBe(422)
  expect(await response.text()).toContain('Maximum 99 per item')
  expect(await CartItem.first()).toMatchObject({ quantity: 90 })
})

test.each([0, 4])(
  'both simultaneous adds count with an initial quantity of %i',
  async (initial) => {
    const store = await StoreFactory.create({ slug: 'quarrel' })
    const product = await ProductFactory.create({
      storeId: store.id,
      stock: 30,
    })
    const cart = await CartFactory.create({ storeId: store.id })
    if (initial > 0) {
      await CartItemFactory.create({
        cartId: cart.id,
        productId: product.id,
        quantity: initial,
      })
    }

    const options = {
      headers: { cookie: `piston_cart_${store.id}=${cart.token}` },
    }
    const add = (quantity: number) =>
      request.post(
        '/stores/quarrel/cart/items',
        { productId: product.id, quantity },
        options,
      )

    const responses = await Promise.all([add(2), add(3)])
    for (const response of responses) {
      assertRedirect(response, '/stores/quarrel/cart', 303)
    }

    const items = await CartItem.where({ cartId: cart.id })
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({
      productId: product.id,
      quantity: initial + 5,
    })
  },
)

test('quantity errors appear at the field on the product and cart pages', async () => {
  const store = await StoreFactory.create({ slug: 'quarrel' })
  const product = await ProductFactory.create({ storeId: store.id, stock: 99 })
  const addPath = '/stores/quarrel/cart/items'
  const invalidQuantities = [
    { quantity: 0, message: 'Enter at least 1' },
    { quantity: 100, message: 'Maximum 99 per item' },
    { quantity: '', message: 'Required' },
  ]

  for (const { quantity, message } of invalidQuantities) {
    const response = await request.post(addPath, {
      productId: product.id,
      quantity,
    })
    await assertInvalid(response, 'quantity', message)
    expect(response.headers.has('set-cookie')).toBe(false)
  }

  expect(await Cart.count()).toBe(0)
  const add = await request.post(addPath, {
    productId: product.id,
    quantity: 1,
  })
  const item = (await CartItem.first())!
  const options = { headers: { cookie: extractCookiePair(add) } }

  for (const { quantity, message } of invalidQuantities) {
    const response = await request.post(
      `${addPath}/${item.id}`,
      { _method: 'PATCH', quantity },
      options,
    )
    await assertInvalid(response, 'quantity', message)
  }

  expect((await item.reload()).quantity).toBe(1)
})

test('an over-stock first add creates no cart or cookie', async () => {
  const store = await StoreFactory.create({ slug: 'quarrel' })
  const product = await ProductFactory.create({ storeId: store.id, stock: 1 })

  const response = await request.post('/stores/quarrel/cart/items', {
    productId: product.id,
    quantity: 2,
  })

  await assertInvalid(response, 'quantity', 'Only 1 in stock')
  expect(response.headers.has('set-cookie')).toBe(false)
  expect(await Cart.count()).toBe(0)
  expect(await CartItem.count()).toBe(0)
})

test('the cart shows when an archived product is no longer available', async () => {
  const store = await StoreFactory.create({ slug: 'quarrel' })
  const cart = await CartFactory.create({ storeId: store.id })
  const product = await ProductFactory.create({
    storeId: store.id,
    status: 'archived',
  })
  const item = await CartItemFactory.create({
    cartId: cart.id,
    productId: product.id,
  })
  const options = {
    headers: { cookie: `piston_cart_${store.id}=${cart.token}` },
  }

  const page = await request.get('/stores/quarrel/cart', undefined, options)
  expect(page.status).toBe(200)
  expect(await page.text()).toContain('No longer available')

  const update = await request.json.patch(
    `/stores/quarrel/cart/items/${item.id}`,
    { quantity: 2 },
    options,
  )
  await assertInvalid(
    update,
    'quantity',
    `${product.name} is no longer available.`,
  )
  expect((await item.reload()).quantity).toBe(1)
})
