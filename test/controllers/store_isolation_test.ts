import { expect, test } from 'vitest'
import { createStore } from '../support/store_helper.js'
import { signInAsOwner } from '../support/store_access.js'

test('public and admin routes reject records owned by another store', async () => {
  const quarrel = await createStore({ slug: 'quarrel' })
  const admin = await signInAsOwner(quarrel)
  const selvedge = await createStore({ slug: 'selvedge' })

  const local = await runInObject(Store, quarrel.id, async () => {
    const product = await ProductFactory.create()
    const cart = await CartFactory.create()
    return { productId: product.id, cartToken: cart.token }
  })

  // Create extra rows in Selvedge so its IDs do not match Quarrel's row 1.
  const foreign = await runInObject(Store, selvedge.id, async () => {
    await CategoryFactory.create()
    const category = await CategoryFactory.create({ slug: 'selvedge-only' })
    await ProductFactory.create()
    const product = await ProductFactory.create({
      categoryId: category.id,
      slug: 'selvedge-cloth',
    })
    await OrderFactory.create()
    const order = await OrderFactory.create()
    const cart = await CartFactory.create()
    await CartItemFactory.create({ cartId: cart.id, productId: product.id })
    const secondCart = await CartFactory.create()
    const item = await CartItemFactory.create({
      cartId: secondCart.id,
      productId: product.id,
    })

    return {
      orderId: order.id,
      orderToken: order.token,
      categoryId: category.id,
      categorySlug: category.slug,
      productId: product.id,
      productSlug: product.slug,
      cartToken: secondCart.token,
      itemId: item.id,
    }
  })

  const foreignAdminOrder = `/admin/quarrel/orders/${foreign.orderId}`
  const foreignAdminProduct = `/admin/quarrel/products/${foreign.productId}`
  const foreignAdminCategory = `/admin/quarrel/categories/${foreign.categoryId}`
  const foreignCartItem = `/stores/quarrel/cart/items/${foreign.itemId}`
  const localCookie = {
    headers: { cookie: `piston_cart_${quarrel.id}=${local.cartToken}` },
  }
  const foreignCookie = {
    headers: { cookie: `piston_cart_${quarrel.id}=${foreign.cartToken}` },
  }

  for (const path of [
    `/stores/quarrel/orders/${foreign.orderToken}`,
    `/stores/quarrel/products/${foreign.productSlug}`,
    `/stores/quarrel?category=${foreign.categorySlug}`,
    foreignAdminOrder,
    `${foreignAdminProduct}/edit`,
    `${foreignAdminCategory}/edit`,
  ]) {
    expect(
      (await (path.startsWith('/admin/') ? admin : request).get(path)).status,
      path,
    ).toBe(404)
  }

  for (const [path, body, options] of [
    [foreignAdminOrder, { _method: 'PATCH', status: 'cancelled' }],
    [foreignAdminProduct, { _method: 'PATCH', name: 'Wrong store' }],
    [`${foreignAdminProduct}/archive`, {}],
    [`${foreignAdminProduct}/restore`, {}],
    [foreignAdminCategory, { _method: 'PATCH', name: 'Wrong store' }],
    [foreignAdminCategory, { _method: 'DELETE' }],
    [foreignCartItem, { _method: 'PATCH', quantity: 2 }, localCookie],
    [foreignCartItem, { _method: 'DELETE' }, localCookie],
    [foreignCartItem, { _method: 'PATCH', quantity: 2 }, foreignCookie],
    [foreignCartItem, { _method: 'DELETE' }, foreignCookie],
    [
      '/stores/quarrel/cart/items',
      { productId: foreign.productId, quantity: 1 },
      localCookie,
    ],
  ] as const) {
    expect(
      (
        await (path.startsWith('/admin/') ? admin : request).post(
          path,
          body,
          options,
        )
      ).status,
      path,
    ).toBe(404)
  }

  const create = await admin.json.post('/admin/quarrel/products', {
    name: 'Tile',
    slug: 'tile',
    categoryId: foreign.categoryId,
    description: 'Glazed tile.',
    price: 2500,
    stock: 5,
    status: 'draft',
    patternMotif: 'quarrel',
    patternScale: 64,
    patternRotation: 0,
    patternColor1: '#f2eadf',
    patternColor2: '#b55d2c',
  })
  await assertInvalid(create, 'categoryId', 'Does not exist')

  const update = await admin.json.patch(
    `/admin/quarrel/products/${local.productId}`,
    { categoryId: foreign.categoryId },
  )
  await assertInvalid(update, 'categoryId', 'Does not exist')
  expect(
    await runInObject(
      Store,
      quarrel.id,
      async () => (await Product.find(local.productId)).categoryId,
    ),
  ).toBeNull()
})
