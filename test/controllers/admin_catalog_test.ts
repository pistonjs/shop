import { expect, test } from 'vitest'
import { createStore } from '../support/store_helper.js'
import { signInAsOwner } from '../support/store_access.js'

test('admin creates, previews, edits, validates and archives products', async () => {
  const store = await createStore({ slug: 'quarrel' })
  const admin = await signInAsOwner(store)
  const categoryId = await runInObject(Store, store.id, async () => {
    const category = await CategoryFactory.create({
      name: 'Floor tiles',
      slug: 'floor-tiles',
    })
    return category.id
  })

  const createResponse = await admin.post('/admin/quarrel/products', {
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
    await admin.get(`/admin/quarrel/products/${createdId}/edit`)
  ).text()
  expect(editPage).toContain('Saved pattern preview')
  expect(editPage).toContain(`pat_preview-${createdId}`)

  // Invalid product submission returns 422 with field errors.
  const invalidResponse = await admin.post('/admin/quarrel/products', {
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
  const duplicateSlugResponse = await admin.post('/admin/quarrel/products', {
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
  const archiveResponse = await admin.post(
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
  const store = await createStore({
    name: 'Quarrel',
    slug: 'quarrel',
    accentColor: '#1d4e4f',
  })
  const admin = await signInAsOwner(store)
  await createStore({ name: 'Linen Mill', slug: 'linen-mill' })

  const createCategory = await admin.post('/admin/quarrel/categories', {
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
  const deleteCategory = await admin.post(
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
  const takenSlug = await admin.post('/admin/quarrel/settings', {
    _method: 'PATCH',
    name: 'Quarrel Studio',
    slug: 'linen-mill',
    tagline: 'Updated ceramic tiles.',
    currency: 'GBP',
    accentColor: '#f5d547',
  })
  await assertInvalid(takenSlug, 'slug', 'Already taken')

  // Store settings update slug and accent colour with AA contrast text.
  const updateSettings = await admin.post('/admin/quarrel/settings', {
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
