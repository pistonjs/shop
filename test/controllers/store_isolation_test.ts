import { env } from 'cloudflare:workers'
import { afterEach, expect, test } from 'vitest'

afterEach(() => {
  delete env.ADMIN_OPEN
})

test('public and admin routes reject records owned by another store', async () => {
  env.ADMIN_OPEN = 'true'
  const quarrel = await StoreFactory.create({ slug: 'quarrel' })
  const selvedge = await StoreFactory.create({ slug: 'selvedge' })
  const order = await OrderFactory.create({ storeId: selvedge.id })
  const category = await CategoryFactory.create({ storeId: selvedge.id })
  const foreignProduct = await ProductFactory.create({
    storeId: selvedge.id,
    categoryId: category.id,
  })
  const localProduct = await ProductFactory.create({ storeId: quarrel.id })
  const localCart = await CartFactory.create({ storeId: quarrel.id })
  const foreignCart = await CartFactory.create({ storeId: selvedge.id })
  const foreignItem = await CartItemFactory.create({
    cartId: foreignCart.id,
    productId: foreignProduct.id,
  })

  const foreignAdminOrder = `/admin/quarrel/orders/${order.id}`
  const foreignAdminProduct = `/admin/quarrel/products/${foreignProduct.id}`
  const foreignAdminCategory = `/admin/quarrel/categories/${category.id}`
  const foreignCartItem = `/stores/quarrel/cart/items/${foreignItem.id}`
  const localCookie = {
    headers: { cookie: `piston_cart_${quarrel.id}=${localCart.token}` },
  }
  const foreignCookie = {
    headers: { cookie: `piston_cart_${quarrel.id}=${foreignCart.token}` },
  }

  for (const path of [
    `/stores/quarrel/orders/${order.token}`,
    `/stores/quarrel/products/${foreignProduct.slug}`,
    `/stores/quarrel?category=${category.slug}`,
    foreignAdminOrder,
    `${foreignAdminProduct}/edit`,
    `${foreignAdminCategory}/edit`,
  ]) {
    expect((await request.get(path)).status, path).toBe(404)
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
      { productId: foreignProduct.id, quantity: 1 },
      localCookie,
    ],
  ] as const) {
    expect((await request.post(path, body, options)).status, path).toBe(404)
  }

  const create = await request.json.post('/admin/quarrel/products', {
    name: 'Tile',
    slug: 'tile',
    categoryId: category.id,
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

  const update = await request.json.patch(
    `/admin/quarrel/products/${localProduct.id}`,
    { categoryId: category.id },
  )
  await assertInvalid(update, 'categoryId', 'Does not exist')
  expect((await localProduct.reload()).categoryId).toBeNull()
})
