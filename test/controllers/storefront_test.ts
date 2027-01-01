import { env } from 'cloudflare:workers'
import { expect, test } from 'vitest'
import { createStore } from '../support/store_helper.js'

test('GET / lists stores with links and hides admin links when ADMIN_OPEN is unset', async () => {
  const quarrel = await createStore({
    name: 'Quarrel',
    slug: 'quarrel',
    tagline: 'Glazed ceramic tiles.',
    currency: 'EUR',
  })

  await runInObject(Store, quarrel.id, async () => {
    await ProductFactory.create({
      name: 'Ochre Lozenge',
      slug: 'ochre-lozenge',
      status: 'active',
    })
    await PublishListingJob.later()
  })
  await runJobs()

  const response = await request.get('/')
  const page = await response.text()

  expect(response.status).toBe(200)
  expect(page).toContain('Quarrel')
  expect(page).toContain('href="/stores/quarrel"')
  expect(page).toContain('<svg')
  expect(page).not.toContain('/admin/quarrel')
})

test('the home page names each store in its admin link', async () => {
  const quarrel = await createStore({ name: 'Quarrel', slug: 'quarrel' })
  const selvedge = await createStore({ name: 'Selvedge', slug: 'selvedge' })
  for (const store of [quarrel, selvedge]) {
    await runInObject(Store, store.id, () => PublishListingJob.later())
  }
  await runJobs()

  env.ADMIN_OPEN = 'true'
  try {
    const response = await request.get('/')
    expect(response.status).toBe(200)
    const page = await response.text()
    expect(page).toContain('href="/admin/quarrel">Manage Quarrel</a>')
    expect(page).toContain('href="/admin/selvedge">Manage Selvedge</a>')
  } finally {
    delete env.ADMIN_OPEN
  }
})

test('storefront shows active products, formats prices and filters by category link', async () => {
  const store = await createStore({
    name: 'Quarrel',
    slug: 'quarrel',
    currency: 'EUR',
  })

  await runInObject(Store, store.id, async () => {
    const floors = await CategoryFactory.create({
      name: 'Floor tiles',
      slug: 'floor-tiles',
    })
    const walls = await CategoryFactory.create({
      name: 'Wall tiles',
      slug: 'wall-tiles',
    })

    await ProductFactory.create({
      categoryId: floors.id,
      name: 'Ochre Lozenge',
      slug: 'ochre-lozenge',
      price: 4800,
      status: 'active',
    })
    await ProductFactory.create({
      categoryId: walls.id,
      name: 'Cobalt Fan',
      slug: 'cobalt-fan',
      price: 6200,
      status: 'active',
    })
    await ProductFactory.create({
      categoryId: floors.id,
      name: 'Kiln Draft',
      slug: 'kiln-draft',
      status: 'draft',
    })
    await ProductFactory.create({
      categoryId: floors.id,
      name: 'Old Archived',
      slug: 'old-archived',
      status: 'archived',
    })
  })

  const allResponse = await request.get('/stores/quarrel')
  const allPage = await allResponse.text()

  expect(allResponse.status).toBe(200)
  expect(allPage).toContain('Ochre Lozenge')
  expect(allPage).toContain('Cobalt Fan')
  expect(allPage).toContain('€48.00')
  expect(allPage).toContain('href="/stores/quarrel?category=floor-tiles"')
  expect(allPage).not.toContain('Kiln Draft')
  expect(allPage).not.toContain('Old Archived')

  const filteredResponse = await request.get(
    '/stores/quarrel?category=floor-tiles',
  )
  const filteredPage = await filteredResponse.text()

  expect(filteredResponse.status).toBe(200)
  expect(filteredPage).toContain('Ochre Lozenge')
  expect(filteredPage).not.toContain('Cobalt Fan')

  const missingCategory = await request.get('/stores/quarrel?category=nope')
  expect(missingCategory.status).toBe(404)
})

test('product page renders escaped text, repeating pattern and out-of-stock state', async () => {
  const store = await createStore({ slug: 'quarrel', currency: 'GBP' })
  const productSlug = await runInObject(Store, store.id, async () => {
    const product = await ProductFactory.create({
      name: 'Tile <script>bad</script>',
      slug: 'tile-script',
      description: 'Glazed <b>clay</b>.',
      price: 1950,
      stock: 0,
      status: 'active',
    })
    return product.slug
  })

  const response = await request.get(`/stores/quarrel/products/${productSlug}`)
  const page = await response.text()

  expect(response.status).toBe(200)
  expect(page).toContain('Tile &lt;script&gt;bad&lt;/script&gt;')
  expect(page).toContain('Glazed &lt;b&gt;clay&lt;/b&gt;.')
  expect(page).not.toContain('<script')
  expect(page).toContain('£19.50')
  expect(page).toContain('currently out of stock')
  expect(page).not.toContain('Add to cart')
})

test('only the platform home links to the admin when it is open', async () => {
  env.ADMIN_OPEN = 'true'
  try {
    const store = await createStore({ slug: 'quarrel' })
    const productSlug = await runInObject(Store, store.id, async () => {
      const product = await ProductFactory.create()
      await PublishListingJob.later()
      return product.slug
    })
    await runJobs()

    const home = await request.get('/')
    expect(await home.text()).toContain('href="/admin/quarrel"')

    for (const path of [
      '/stores/quarrel',
      `/stores/quarrel/products/${productSlug}`,
      '/stores/quarrel/cart',
      '/stores/quarrel/checkout',
    ]) {
      const response = await request.get(path)
      expect(response.status).toBe(200)
      expect(await response.text()).not.toContain('href="/admin/')
    }
  } finally {
    delete env.ADMIN_OPEN
  }
})

test('the home page uses the new address before the settings job runs', async () => {
  const store = await createStore({ slug: 'quarrel', name: 'Quarrel' })
  await createStore({ slug: 'unlisted' })
  await runInObject(Store, store.id, () => PublishListingJob.later())
  await runJobs()

  env.ADMIN_OPEN = 'true'
  try {
    const response = await request.patch('/admin/quarrel/settings', {
      slug: 'quarrel-studio',
      name: 'Quarrel Studio',
      tagline: store.tagline,
      currency: store.currency,
      accentColor: store.accentColor,
    })
    assertRedirect(response, '/admin/quarrel-studio/settings', 303)
    assertEnqueued(PublishListingJob)

    const home = await request.get('/')
    expect(home.status).toBe(200)
    const page = await home.text()
    expect(page).toContain('href="/stores/quarrel-studio"')
    expect(page).toContain('href="/admin/quarrel-studio">Manage Quarrel</a>')
    expect(page).not.toContain('href="/stores/quarrel"')
    expect(page).not.toContain('href="/stores/unlisted"')
  } finally {
    delete env.ADMIN_OPEN
  }
})

test('the home page finds listings after the first page of the registry', async () => {
  for (let index = 1; index <= 100; index++) {
    const slug = `unlisted-${index}`
    await RegisteredObject.create({
      objectClass: 'Store',
      uuid: crypto.randomUUID(),
      lookup: JSON.stringify({ slug }),
      lookupKey: JSON.stringify(['Store', [['slug', slug]]]),
      state: 'ready',
    })
  }
  const store = await createStore({ slug: 'listed' })
  await runInObject(Store, store.id, () => PublishListingJob.later())
  await runJobs()

  const home = await request.get('/')
  expect(home.status).toBe(200)
  const page = await home.text()
  expect(page).toContain('href="/stores/listed"')
  expect(page).not.toContain('href="/stores/unlisted-')
})
