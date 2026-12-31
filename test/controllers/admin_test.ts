import { env } from 'cloudflare:workers'
import { afterEach, expect, test } from 'vitest'

afterEach(() => {
  delete env.ADMIN_OPEN
})

test('admin returns 404 by default when ADMIN_OPEN is unset or not true', async () => {
  const store = await StoreFactory.create({ slug: 'quarrel' })
  const order = await OrderFactory.create({ storeId: store.id })
  const product = await ProductFactory.create({ storeId: store.id })
  const category = await CategoryFactory.create({ storeId: store.id })

  const paths = [
    '/admin/quarrel',
    `/admin/quarrel/orders/${order.id}`,
    '/admin/quarrel/products',
    '/admin/quarrel/products/new',
    `/admin/quarrel/products/${product.id}/edit`,
    '/admin/quarrel/categories',
    `/admin/quarrel/categories/${category.id}/edit`,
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
  expect(await Product.where({ name: 'Blocked' }).count()).toBe(0)
})

test('admin shows the no-sign-in notice and updates order status, returning stock on cancel', async () => {
  env.ADMIN_OPEN = 'true'

  const store = await StoreFactory.create({ slug: 'quarrel', currency: 'EUR' })
  const product = await ProductFactory.create({
    storeId: store.id,
    name: 'Ochre Lozenge',
    stock: 3,
  })
  const order = await OrderFactory.create({
    storeId: store.id,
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

  const listResponse = await request.get('/admin/quarrel')
  const listPage = await listResponse.text()
  expect(listResponse.status).toBe(200)
  expect(listPage).toContain('No sign-in is built yet')
  expect(listPage).toContain('QRL-2001')

  const packResponse = await request.post(`/admin/quarrel/orders/${order.id}`, {
    _method: 'PATCH',
    status: 'packed',
  })
  assertRedirect(packResponse, `/admin/quarrel/orders/${order.id}`, 303)
  expect((await order.reload()).status).toBe('packed')
  expect((await product.reload()).stock).toBe(3)

  const cancelResponse = await request.post(
    `/admin/quarrel/orders/${order.id}`,
    { _method: 'PATCH', status: 'cancelled' },
  )
  assertRedirect(cancelResponse, `/admin/quarrel/orders/${order.id}`, 303)
  expect((await order.reload()).status).toBe('cancelled')
  expect((await product.reload()).stock).toBe(5)

  // Cancelling again does not return stock a second time.
  await request.post(`/admin/quarrel/orders/${order.id}`, {
    _method: 'PATCH',
    status: 'cancelled',
  })
  expect((await product.reload()).stock).toBe(5)

  // Reopening a cancelled order is rejected.
  const reopen = await request.post(`/admin/quarrel/orders/${order.id}`, {
    _method: 'PATCH',
    status: 'packed',
  })
  expect(reopen.status).toBe(422)
  expect(await reopen.text()).toContain('Cancelled orders cannot be reopened')
  expect((await order.reload()).status).toBe('cancelled')
})

test('admin creates, previews, edits, validates and archives products', async () => {
  env.ADMIN_OPEN = 'true'

  const store = await StoreFactory.create({ slug: 'quarrel' })
  const category = await CategoryFactory.create({
    storeId: store.id,
    name: 'Floor tiles',
    slug: 'floor-tiles',
  })

  const createResponse = await request.post('/admin/quarrel/products', {
    name: 'Terracotta Star',
    slug: 'terracotta-star',
    categoryId: String(category.id),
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

  const created = await Product.where({ slug: 'terracotta-star' }).first()
  expect(created).not.toBeNull()
  assertRedirect(
    createResponse,
    `/admin/quarrel/products/${created!.id}/edit`,
    303,
  )

  const editPage = await (
    await request.get(`/admin/quarrel/products/${created!.id}/edit`)
  ).text()
  expect(editPage).toContain('Saved pattern preview')
  expect(editPage).toContain(`pat_preview-${created!.id}`)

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
    `/admin/quarrel/products/${created!.id}/archive`,
  )
  assertRedirect(archiveResponse, '/admin/quarrel/products', 303)
  expect((await created!.reload()).status).toBe('archived')

  const storefrontProduct = await request.get(
    '/stores/quarrel/products/terracotta-star',
  )
  expect(storefrontProduct.status).toBe(404)
})

test('admin manages categories and store settings', async () => {
  env.ADMIN_OPEN = 'true'

  const store = await StoreFactory.create({
    name: 'Quarrel',
    slug: 'quarrel',
    accentColor: '#1d4e4f',
  })

  const createCategory = await request.post('/admin/quarrel/categories', {
    name: 'Courtyard',
    slug: 'courtyard',
  })
  assertRedirect(createCategory, '/admin/quarrel/categories', 303)

  const category = (await Category.where({ slug: 'courtyard' }).first())!
  const product = await ProductFactory.create({
    storeId: store.id,
    categoryId: category.id,
  })

  // Deleting a category unlinks its products rather than failing or deleting products.
  const deleteCategory = await request.post(
    `/admin/quarrel/categories/${category.id}`,
    { _method: 'DELETE' },
  )
  assertRedirect(deleteCategory, '/admin/quarrel/categories', 303)
  expect((await product.reload()).categoryId).toBeNull()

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

  const storefront = await (await request.get('/stores/quarrel-studio')).text()
  expect(storefront).toContain('Quarrel Studio')
  expect(storefront).toContain('--accent:#f5d547')
  expect(storefront).toContain('--accent-ink:#000000')
})
