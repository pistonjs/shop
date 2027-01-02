import { expect, test, vi } from 'vitest'
import { requestUntilLimited } from '../support/rate_limit.js'
import { createStore } from '../support/store_helper.js'

function extractCookiePair(response: Response): string {
  const header = response.headers.get('set-cookie')
  expect(header).toBeTruthy()
  return header!.split(';', 1)[0]!
}

test('adding, updating and removing cart items uses an HttpOnly SameSite=Lax cookie', async () => {
  const store = await createStore({ slug: 'quarrel', currency: 'EUR' })
  const productId = await runInObject(Store, store.id, async () => {
    const product = await ProductFactory.create({
      name: 'Ochre Lozenge',
      slug: 'ochre-lozenge',
      price: 4800,
      stock: 5,
      status: 'active',
    })
    return product.id
  })

  const addResponse = await request.post('/stores/quarrel/cart/items', {
    productId,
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

  const cartItem = await runInObject(Store, store.id, async () => {
    const item = await CartItem.first()
    return item ? { id: item.id, quantity: item.quantity } : null
  })
  expect(cartItem?.quantity).toBe(2)

  const updateResponse = await request.post(
    `/stores/quarrel/cart/items/${cartItem!.id}`,
    { _method: 'PATCH', quantity: 3 },
    { headers: { cookie } },
  )
  assertRedirect(updateResponse, '/stores/quarrel/cart', 303)
  expect(
    await runInObject(
      Store,
      store.id,
      async () => (await CartItem.find(cartItem!.id)).quantity,
    ),
  ).toBe(3)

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
  expect(await runInObject(Store, store.id, () => CartItem.count())).toBe(0)
})

test('cart tokens are isolated between visitors and between stores', async () => {
  const quarrel = await createStore({ slug: 'quarrel' })
  const selvedge = await createStore({ slug: 'selvedge' })

  const tileId = await runInObject(Store, quarrel.id, async () => {
    const tile = await ProductFactory.create({
      name: 'Ochre Lozenge',
      slug: 'ochre-lozenge',
      stock: 5,
      status: 'active',
    })
    return tile.id
  })

  const clothId = await runInObject(Store, selvedge.id, async () => {
    const cloth = await ProductFactory.create({
      name: 'Indigo Ticking',
      slug: 'indigo-ticking',
      stock: 5,
      status: 'active',
    })
    return cloth.id
  })

  const visitorAAdd = await request.post('/stores/quarrel/cart/items', {
    productId: tileId,
    quantity: 1,
  })
  const cookieA = extractCookiePair(visitorAAdd)
  const tokenA = cookieA.split('=')[1]!
  const itemAId = await runInObject(
    Store,
    quarrel.id,
    async () => (await CartItem.where({ productId: tileId }).first())!.id,
  )

  // Visitor B (no cookie) sees an empty cart and cannot modify Visitor A's item.
  const visitorBCart = await request.get('/stores/quarrel/cart')
  expect(await visitorBCart.text()).toContain('Your cart is empty')

  const visitorBUpdate = await request.post(
    `/stores/quarrel/cart/items/${itemAId}`,
    { _method: 'PATCH', quantity: 4 },
  )
  expect(visitorBUpdate.status).toBe(404)

  // Visitor B with their own cart cookie still cannot touch Visitor A's item.
  const visitorBAdd = await request.post('/stores/quarrel/cart/items', {
    productId: tileId,
    quantity: 1,
  })
  const cookieB = extractCookiePair(visitorBAdd)

  const crossVisitorDelete = await request.post(
    `/stores/quarrel/cart/items/${itemAId}`,
    { _method: 'DELETE' },
    { headers: { cookie: cookieB } },
  )
  expect(crossVisitorDelete.status).toBe(404)
  expect(
    await runInObject(Store, quarrel.id, async () => {
      const found = await CartItem.find(itemAId)
      return { quantity: found.quantity }
    }),
  ).toMatchObject({ quantity: 1 })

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
    { productId: clothId, quantity: 2 },
    { headers: { cookie: cookieA } },
  )
  const selvedgeCookie = extractCookiePair(selvedgeAdd)
  expect(selvedgeCookie).toContain(`piston_cart_${selvedge.id}=`)
  expect(selvedgeCookie).not.toBe(cookieA)
})

test('adding past 99 reports the quantity limit even when stock is also too low', async () => {
  const store = await createStore({ slug: 'quarrel' })
  const productId = await runInObject(
    Store,
    store.id,
    async () => (await ProductFactory.create({ stock: 95 })).id,
  )
  const add = await request.post('/stores/quarrel/cart/items', {
    productId,
    quantity: 90,
  })

  const response = await request.post(
    '/stores/quarrel/cart/items',
    { productId, quantity: 10 },
    { headers: { cookie: extractCookiePair(add) } },
  )

  expect(response.status).toBe(422)
  expect(await response.text()).toContain('Maximum 99 per item')
  expect(
    await runInObject(Store, store.id, async () => {
      const item = await CartItem.first()
      return item ? { quantity: item.quantity } : null
    }),
  ).toMatchObject({ quantity: 90 })
})

test.each([0, 4])(
  'both simultaneous adds count with an initial quantity of %i',
  async (initial) => {
    const store = await createStore({ slug: 'quarrel' })
    const { productId, cartId, cartToken } = await runInObject(
      Store,
      store.id,
      async () => {
        const product = await ProductFactory.create({ stock: 30 })
        const cart = await CartFactory.create()
        if (initial > 0) {
          await CartItemFactory.create({
            cartId: cart.id,
            productId: product.id,
            quantity: initial,
          })
        }
        return { productId: product.id, cartId: cart.id, cartToken: cart.token }
      },
    )

    const options = {
      headers: { cookie: `piston_cart_${store.id}=${cartToken}` },
    }
    const add = (quantity: number) =>
      request.post(
        '/stores/quarrel/cart/items',
        { productId, quantity },
        options,
      )

    const responses = await Promise.all([add(2), add(3)])
    for (const response of responses) {
      assertRedirect(response, '/stores/quarrel/cart', 303)
    }

    const items = await runInObject(Store, store.id, async () => {
      const rows = await CartItem.where({ cartId })
      return rows.map((row) => ({
        productId: row.productId,
        quantity: row.quantity,
      }))
    })
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({
      productId,
      quantity: initial + 5,
    })
  },
)

test('quantity errors appear at the field on the product and cart pages', async () => {
  const store = await createStore({ slug: 'quarrel' })
  const productId = await runInObject(
    Store,
    store.id,
    async () =>
      (await ProductFactory.create({ stock: 99, slug: 'lozenge' })).id,
  )
  const page = await request.get('/stores/quarrel/products/lozenge')
  expect(page.status).toBe(200)
  expect(await page.text()).toMatch(
    /<input\b[^>]*name="quantity"[^>]*value="1"/,
  )

  const addPath = '/stores/quarrel/cart/items'
  const invalidQuantities = [
    { quantity: 0, message: 'Enter at least 1' },
    { quantity: 100, message: 'Maximum 99 per item' },
    { quantity: '', message: 'Required' },
  ]

  for (const { quantity, message } of invalidQuantities) {
    const response = await request.post(addPath, { productId, quantity })
    await assertInvalid(response, 'quantity', message)
    expect(response.headers.has('set-cookie')).toBe(false)
    if (quantity === '') {
      expect(await response.text()).toMatch(
        /<input\b[^>]*name="quantity"[^>]*value=""/,
      )
    }
  }

  expect(await runInObject(Store, store.id, () => Cart.count())).toBe(0)
  const add = await request.post(addPath, { productId, quantity: 1 })
  const itemId = await runInObject(
    Store,
    store.id,
    async () => (await CartItem.first())!.id,
  )
  const options = { headers: { cookie: extractCookiePair(add) } }

  for (const { quantity, message } of invalidQuantities) {
    const response = await request.post(
      `${addPath}/${itemId}`,
      { _method: 'PATCH', quantity },
      options,
    )
    await assertInvalid(response, 'quantity', message)
  }

  expect(
    await runInObject(
      Store,
      store.id,
      async () => (await CartItem.find(itemId)).quantity,
    ),
  ).toBe(1)
})

test('cart updates validate the quantity before looking up the item', async () => {
  await createStore({ slug: 'quarrel' })

  const response = await request.json.patch('/stores/quarrel/cart/items/1', {
    quantity: 0,
  })

  await assertInvalid(response, 'quantity', 'Enter at least 1')
})

test('two concurrent removals can only remove a cart item once', async () => {
  const store = await createStore({ slug: 'quarrel' })
  const { itemId, cartToken } = await runInObject(Store, store.id, async () => {
    const cart = await CartFactory.create()
    const product = await ProductFactory.create()
    const item = await CartItemFactory.create({
      cartId: cart.id,
      productId: product.id,
    })
    return { itemId: item.id, cartToken: cart.token }
  })
  const remove = () =>
    request.delete(`/stores/quarrel/cart/items/${itemId}`, undefined, {
      headers: { cookie: `piston_cart_${store.id}=${cartToken}` },
    })

  const responses = await Promise.all([remove(), remove()])
  expect(responses.map(({ status }) => status).sort()).toEqual([303, 404])
  expect(await runInObject(Store, store.id, () => CartItem.count())).toBe(0)
})

test('an over-stock first add creates no cart or cookie', async () => {
  const store = await createStore({ slug: 'quarrel' })
  const productId = await runInObject(
    Store,
    store.id,
    async () => (await ProductFactory.create({ stock: 1 })).id,
  )

  const response = await request.post('/stores/quarrel/cart/items', {
    productId,
    quantity: 2,
  })

  await assertInvalid(response, 'quantity', 'Only 1 in stock')
  expect(response.headers.has('set-cookie')).toBe(false)
  expect(await runInObject(Store, store.id, () => Cart.count())).toBe(0)
  expect(await runInObject(Store, store.id, () => CartItem.count())).toBe(0)
})

test('a rejected add renders the stock checked by the cart', async () => {
  const store = await createStore({ slug: 'quarrel' })
  const productId = await runInObject(Store, store.id, async () => {
    const product = await ProductFactory.create({ stock: 5 })
    const add = Cart.add.bind(Cart)
    vi.spyOn(Cart, 'add').mockImplementationOnce(async (...args) => {
      // Another sale lands before the cart checks stock.
      await (await Product.find(product.id)).update({ stock: 1 })
      return add(...args)
    })
    return product.id
  })

  try {
    const response = await request.post('/stores/quarrel/cart/items', {
      productId,
      quantity: 2,
    })

    await assertInvalid(response, 'quantity', 'Only 1 in stock')
    const page = await response.text()
    expect(page).toMatch(/<input\b[^>]*name="quantity"[^>]*max="1"/)
    expect(page).toContain('<dd>1 in stock</dd>')
  } finally {
    await runInObject(Store, store.id, () => vi.restoreAllMocks())
  }
})

test('the cart shows when an archived product is no longer available', async () => {
  const store = await createStore({ slug: 'quarrel' })
  const { cartToken, productName, itemId } = await runInObject(
    Store,
    store.id,
    async () => {
      const cart = await CartFactory.create()
      const product = await ProductFactory.create({ status: 'archived' })
      const item = await CartItemFactory.create({
        cartId: cart.id,
        productId: product.id,
      })
      return {
        cartToken: cart.token,
        productName: product.name,
        itemId: item.id,
      }
    },
  )
  const options = {
    headers: { cookie: `piston_cart_${store.id}=${cartToken}` },
  }

  const page = await request.get('/stores/quarrel/cart', undefined, options)
  expect(page.status).toBe(200)
  expect(await page.text()).toContain('No longer available')

  const update = await request.json.patch(
    `/stores/quarrel/cart/items/${itemId}`,
    { quantity: 2 },
    options,
  )
  await assertInvalid(
    update,
    'quantity',
    `${productName} is no longer available.`,
  )
  expect(
    await runInObject(
      Store,
      store.id,
      async () => (await CartItem.find(itemId)).quantity,
    ),
  ).toBe(1)
})

test('adding to the cart is rate limited to 30 attempts per minute with a readable page', async () => {
  const store = await createStore({ slug: 'quarrel' })
  const productId = await runInObject(
    Store,
    store.id,
    async () => (await ProductFactory.create({ stock: 99 })).id,
  )
  const headers = { 'cf-connecting-ip': '198.51.100.10' }

  const limited = await requestUntilLimited(30, () =>
    request.post(
      '/stores/quarrel/cart/items',
      { productId, quantity: 1 },
      { headers },
    ),
  )
  expect(limited.headers.get('content-type')).toContain('text/html')
  const page = await limited.text()
  expect(page).toContain('Too many attempts. Try again in a minute.')
  expect(page).toContain('Status 429')

  // Another network and sign-in have separate counters.
  const otherVisitor = await request.post(
    '/stores/quarrel/cart/items',
    { productId, quantity: 1 },
    { headers: { 'cf-connecting-ip': '198.51.100.11' } },
  )
  assertRedirect(otherVisitor, '/stores/quarrel/cart', 303)

  const signInAttempt = await request.post(
    '/sign-in',
    { email: 'unknown@example.com', password: 'wrong' },
    { headers },
  )
  expect(signInAttempt.status).toBe(422)
})
