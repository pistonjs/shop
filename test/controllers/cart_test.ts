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
