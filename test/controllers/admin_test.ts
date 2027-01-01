import { env } from 'cloudflare:workers'
import { afterEach, expect, test } from 'vitest'
import { createStore } from '../support/store_helper.js'

afterEach(() => {
  delete env.ADMIN_OPEN
})

test('admin returns 404 by default when ADMIN_OPEN is unset or not true', async () => {
  const store = await createStore({ slug: 'quarrel' })
  const { orderId, productId, categoryId } = await runInObject(
    Store,
    store.id,
    async () => {
      const order = await OrderFactory.create()
      const product = await ProductFactory.create()
      const category = await CategoryFactory.create()
      return {
        orderId: order.id,
        productId: product.id,
        categoryId: category.id,
      }
    },
  )

  const paths = [
    '/admin/quarrel',
    `/admin/quarrel/orders/${orderId}`,
    '/admin/quarrel/products',
    '/admin/quarrel/products/new',
    `/admin/quarrel/products/${productId}/edit`,
    '/admin/quarrel/categories',
    `/admin/quarrel/categories/${categoryId}/edit`,
    '/admin/quarrel/settings',
  ]

  for (const path of paths) {
    const response = await request.get(path)
    expect(response.status).toBe(404)
  }

  env.ADMIN_OPEN = 'false'
  const closedPost = await request.post('/admin/quarrel/products', {
    name: 'Blocked',
  })
  expect(closedPost.status).toBe(404)
  expect(
    await runInObject(Store, store.id, () =>
      Product.where({ name: 'Blocked' }).count(),
    ),
  ).toBe(0)
})

test('settings reject a taken address and keep submitted fields at the current address', async () => {
  env.ADMIN_OPEN = 'true'
  const store = await createStore({ slug: 'quarrel', name: 'Quarrel' })
  const otherStore = await createStore({ slug: 'selvedge' })

  const response = await request.patch('/admin/quarrel/settings', {
    slug: otherStore.slug,
    name: 'Quarrel Studio',
    tagline: 'New tagline.',
    currency: 'GBP',
    accentColor: '#f5d547',
  })

  await assertInvalid(response, 'slug', 'Already taken')
  const page = await response.text()
  expect(page).toContain('value="Quarrel Studio"')
  expect(page).toContain('value="selvedge"')
  expect(page).toContain('value="New tagline."')
  expect(page).toContain('value="GBP" selected')
  expect(page).toContain('value="#f5d547"')
  expect(page).toContain('href="/stores/quarrel"')
  expect(page).toContain('href="/admin/quarrel/products"')
  expect(page).toContain('action="/admin/quarrel/settings"')
  expect(
    await runInObject(Store, store.id, async () => {
      return (await StoreProfile.current()).toJSON()
    }),
  ).toMatchObject({
    name: store.name,
    tagline: store.tagline,
    currency: store.currency,
    accentColor: store.accentColor,
  })
  expect((await Store.findBy({ slug: 'quarrel' })).id).toBe(store.id)
  assertNotEnqueued(PublishListingJob)
})

test('a failed profile save keeps the new address and the old settings', async () => {
  env.ADMIN_OPEN = 'true'
  const store = await createStore({
    slug: 'quarrel',
    name: 'Quarrel',
    currency: 'EUR',
  })
  await runInObject(Store, store.id, (object) => {
    object.ctx.storage.sql.exec(`
      CREATE TRIGGER reject_profile_update BEFORE UPDATE ON store_profiles
      BEGIN
        SELECT RAISE(ABORT, 'Test profile write failure');
      END
    `)
  })

  const response = await request.patch('/admin/quarrel/settings', {
    slug: 'quarrel-studio',
    name: 'Quarrel Studio',
    tagline: 'New tagline.',
    currency: 'GBP',
    accentColor: '#f5d547',
  })

  expect(response.status).toBe(500)
  expect(
    await runInObject(Store, store.id, async () => {
      return (await StoreProfile.current()).toJSON()
    }),
  ).toMatchObject({
    name: store.name,
    tagline: store.tagline,
    currency: store.currency,
    accentColor: store.accentColor,
  })
  expect((await request.get('/stores/quarrel')).status).toBe(404)
  expect((await request.get('/stores/quarrel-studio')).status).toBe(200)
  assertNotEnqueued(PublishListingJob)
})

test('admin shows the no-sign-in notice and updates order status, returning stock on cancel', async () => {
  env.ADMIN_OPEN = 'true'

  const store = await createStore({ slug: 'quarrel', currency: 'EUR' })
  const { productId, orderId } = await runInObject(
    Store,
    store.id,
    async () => {
      const product = await ProductFactory.create({
        name: 'Ochre Lozenge',
        stock: 3,
      })
      const order = await OrderFactory.create({
        orderNumber: 'QRL-2001',
        status: 'new',
        currency: 'EUR',
        totalPrice: 9600,
      })
      await OrderItemFactory.create({
        orderId: order.id,
        productId: product.id,
        productName: product.name,
        unitPrice: 4800,
        quantity: 2,
        lineTotal: 9600,
      })
      return { productId: product.id, orderId: order.id }
    },
  )

  const listResponse = await request.get('/admin/quarrel')
  const listPage = await listResponse.text()
  expect(listResponse.status).toBe(200)
  expect(listPage).toContain('No sign-in is built yet')
  expect(listPage).toContain('ADMIN_OPEN=true')
  expect(listPage).toContain('QRL-2001')

  const packResponse = await request.post(`/admin/quarrel/orders/${orderId}`, {
    _method: 'PATCH',
    status: 'packed',
  })
  assertRedirect(packResponse, `/admin/quarrel/orders/${orderId}`, 303)
  expect(
    await runInObject(Store, store.id, async () => ({
      status: (await Order.find(orderId)).status,
      stock: (await Product.find(productId)).stock,
    })),
  ).toEqual({ status: 'packed', stock: 3 })

  const cancelResponse = await request.post(
    `/admin/quarrel/orders/${orderId}`,
    { _method: 'PATCH', status: 'cancelled' },
  )
  assertRedirect(cancelResponse, `/admin/quarrel/orders/${orderId}`, 303)
  expect(
    await runInObject(Store, store.id, async () => ({
      status: (await Order.find(orderId)).status,
      stock: (await Product.find(productId)).stock,
    })),
  ).toEqual({ status: 'cancelled', stock: 5 })

  // Cancelling again does not return stock a second time.
  await request.post(`/admin/quarrel/orders/${orderId}`, {
    _method: 'PATCH',
    status: 'cancelled',
  })
  expect(
    await runInObject(
      Store,
      store.id,
      async () => (await Product.find(productId)).stock,
    ),
  ).toBe(5)

  // Reopening a cancelled order is rejected.
  const reopen = await request.post(`/admin/quarrel/orders/${orderId}`, {
    _method: 'PATCH',
    status: 'packed',
  })
  expect(reopen.status).toBe(422)
  expect(await reopen.text()).toContain('Cancelled orders cannot be reopened')
  expect(
    await runInObject(
      Store,
      store.id,
      async () => (await Order.find(orderId)).status,
    ),
  ).toBe('cancelled')
})

test('admin creates, previews, edits, validates and archives products', async () => {
  env.ADMIN_OPEN = 'true'

  const store = await createStore({ slug: 'quarrel' })
  const categoryId = await runInObject(Store, store.id, async () => {
    const category = await CategoryFactory.create({
      name: 'Floor tiles',
      slug: 'floor-tiles',
    })
    return category.id
  })

  const createResponse = await request.post('/admin/quarrel/products', {
    name: 'Terracotta Star',
    slug: 'terracotta-star',
    categoryId: String(categoryId),
    description: 'Glazed star tile.',
    price: '5500',
    stock: '12',
    status: 'active',
    patternMotif: 'star_cross',
    patternColor1: '#f0e6d8',
    patternColor2: '#9e4733',
    patternColor3: '#235347',
    patternColor4: '',
    patternScale: '72',
    patternRotation: '15',
  })

  const createdId = await runInObject(
    Store,
    store.id,
    async () => (await Product.where({ slug: 'terracotta-star' }).first())?.id,
  )
  expect(createdId).toBeTruthy()
  assertRedirect(
    createResponse,
    `/admin/quarrel/products/${createdId}/edit`,
    303,
  )

  const editPage = await (
    await request.get(`/admin/quarrel/products/${createdId}/edit`)
  ).text()
  expect(editPage).toContain('Saved pattern preview')
  expect(editPage).toContain(`pat_preview-${createdId}`)

  // Invalid product submission returns 422 with field errors.
  const invalidResponse = await request.post('/admin/quarrel/products', {
    name: 'Bad Tile',
    slug: 'terracotta-star',
    description: 'Duplicate slug and bad colour.',
    price: '0',
    stock: '-2',
    status: 'active',
    patternMotif: 'quarrel',
    patternColor1: 'not-a-color',
    patternColor2: '#112233',
    patternScale: '64',
    patternRotation: '0',
  })

  await assertInvalid(invalidResponse, 'price', 'Must be at least 1')
  await assertInvalid(invalidResponse, 'stock', 'Must be at least 0')
  await assertInvalid(
    invalidResponse,
    'patternColor1',
    'Use a six-digit hex colour',
  )

  // Duplicate slug within the same store re-renders the form with Already taken.
  const duplicateSlugResponse = await request.post('/admin/quarrel/products', {
    name: 'Another Star',
    slug: 'terracotta-star',
    description: 'Valid fields except duplicate slug.',
    price: '4500',
    stock: '4',
    status: 'active',
    patternMotif: 'quarrel',
    patternColor1: '#f0e6d8',
    patternColor2: '#9e4733',
    patternScale: '64',
    patternRotation: '0',
  })

  await assertInvalid(duplicateSlugResponse, 'slug', 'Already taken')

  // Archive hides the product from the storefront.
  const archiveResponse = await request.post(
    `/admin/quarrel/products/${createdId}/archive`,
  )
  assertRedirect(archiveResponse, '/admin/quarrel/products', 303)
  expect(
    await runInObject(
      Store,
      store.id,
      async () => (await Product.find(createdId!)).status,
    ),
  ).toBe('archived')

  const storefrontProduct = await request.get(
    '/stores/quarrel/products/terracotta-star',
  )
  expect(storefrontProduct.status).toBe(404)
})

test('admin manages categories, renames the store while keeping carts and rejects taken slugs', async () => {
  env.ADMIN_OPEN = 'true'

  const store = await createStore({
    name: 'Quarrel',
    slug: 'quarrel',
    accentColor: '#1d4e4f',
  })
  await createStore({ name: 'Selvedge', slug: 'selvedge' })

  const createCategory = await request.post('/admin/quarrel/categories', {
    name: 'Courtyard',
    slug: 'courtyard',
  })
  assertRedirect(createCategory, '/admin/quarrel/categories', 303)

  const { categoryId, productId } = await runInObject(
    Store,
    store.id,
    async () => {
      const category = (await Category.where({ slug: 'courtyard' }).first())!
      const product = await ProductFactory.create({
        categoryId: category.id,
        name: 'Ochre Lozenge',
      })
      return { categoryId: category.id, productId: product.id }
    },
  )

  // Deleting a category unlinks its products rather than failing or deleting products.
  const deleteCategory = await request.post(
    `/admin/quarrel/categories/${categoryId}`,
    { _method: 'DELETE' },
  )
  assertRedirect(deleteCategory, '/admin/quarrel/categories', 303)
  expect(
    await runInObject(
      Store,
      store.id,
      async () => (await Product.find(productId)).categoryId,
    ),
  ).toBeNull()

  // Put an item in the visitor's cart before renaming the store.
  const addToCart = await request.post('/stores/quarrel/cart/items', {
    productId,
    quantity: 2,
  })
  const cartCookie = addToCart.headers.get('set-cookie')!.split(';', 1)[0]!

  // Renaming to a slug used by another store shows Already taken on the slug field.
  const takenSlug = await request.post('/admin/quarrel/settings', {
    _method: 'PATCH',
    name: 'Quarrel Studio',
    slug: 'selvedge',
    tagline: 'Updated ceramic tiles.',
    currency: 'GBP',
    accentColor: '#f5d547',
  })
  await assertInvalid(takenSlug, 'slug', 'Already taken')

  // Store settings update slug and accent colour with AA contrast text.
  const updateSettings = await request.post('/admin/quarrel/settings', {
    _method: 'PATCH',
    name: 'Quarrel Studio',
    slug: 'quarrel-studio',
    tagline: 'Updated ceramic tiles.',
    currency: 'GBP',
    accentColor: '#f5d547',
  })
  assertRedirect(updateSettings, '/admin/quarrel-studio/settings', 303)

  // Old address is gone; new address serves the store and keeps the visitor's cart.
  expect((await request.get('/stores/quarrel')).status).toBe(404)

  const storefront = await (await request.get('/stores/quarrel-studio')).text()
  expect(storefront).toContain('Quarrel Studio')
  expect(storefront).toContain('--accent:#f5d547')
  expect(storefront).toContain('--accent-ink:#000000')

  const renamedCart = await request.get(
    '/stores/quarrel-studio/cart',
    undefined,
    { headers: { cookie: cartCookie } },
  )
  expect(renamedCart.status).toBe(200)
  expect(await renamedCart.text()).toContain('Ochre Lozenge')

  // The listing job updates the home page listing to the new slug.
  await runJobs()
  const homePage = await (await request.get('/')).text()
  expect(homePage).toContain('href="/stores/quarrel-studio"')
  expect(homePage).not.toContain('href="/stores/quarrel"')
})
