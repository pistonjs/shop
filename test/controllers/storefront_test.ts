import { env } from 'cloudflare:workers'
import { expect, test } from 'vitest'

test('GET / lists stores with links and hides admin links when ADMIN_OPEN is unset', async () => {
  const quarrel = await StoreFactory.create({
    name: 'Quarrel',
    slug: 'quarrel',
    tagline: 'Glazed ceramic tiles.',
    currency: 'EUR',
  })

  await ProductFactory.create({
    storeId: quarrel.id,
    name: 'Ochre Lozenge',
    slug: 'ochre-lozenge',
    status: 'active',
  })

  const response = await request.get('/')
  const page = await response.text()

  expect(response.status).toBe(200)
  expect(page).toContain('Quarrel')
  expect(page).toContain('href="/stores/quarrel"')
  expect(page).toContain('<svg')
  expect(page).not.toContain('/admin/quarrel')
})

test('storefront shows active products, formats prices and filters by category link', async () => {
  const store = await StoreFactory.create({
    name: 'Quarrel',
    slug: 'quarrel',
    currency: 'EUR',
  })

  const floors = await CategoryFactory.create({
    storeId: store.id,
    name: 'Floor tiles',
    slug: 'floor-tiles',
  })

  const walls = await CategoryFactory.create({
    storeId: store.id,
    name: 'Wall tiles',
    slug: 'wall-tiles',
  })

  await ProductFactory.create({
    storeId: store.id,
    categoryId: floors.id,
    name: 'Ochre Lozenge',
    slug: 'ochre-lozenge',
    price: 4800,
    status: 'active',
  })

  await ProductFactory.create({
    storeId: store.id,
    categoryId: walls.id,
    name: 'Cobalt Fan',
    slug: 'cobalt-fan',
    price: 6200,
    status: 'active',
  })

  await ProductFactory.create({
    storeId: store.id,
    categoryId: floors.id,
    name: 'Kiln Draft',
    slug: 'kiln-draft',
    status: 'draft',
  })

  await ProductFactory.create({
    storeId: store.id,
    categoryId: floors.id,
    name: 'Old Archived',
    slug: 'old-archived',
    status: 'archived',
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
  const store = await StoreFactory.create({ slug: 'quarrel', currency: 'GBP' })
  const product = await ProductFactory.create({
    storeId: store.id,
    name: 'Tile <script>bad</script>',
    slug: 'tile-script',
    description: 'Glazed <b>clay</b>.',
    price: 1950,
    stock: 0,
    status: 'active',
  })

  const response = await request.get(`/stores/quarrel/products/${product.slug}`)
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
    const store = await StoreFactory.create({ slug: 'quarrel' })
    const product = await ProductFactory.create({ storeId: store.id })
    const home = await request.get('/')
    expect(await home.text()).toContain('href="/admin/quarrel"')

    for (const path of [
      '/stores/quarrel',
      `/stores/quarrel/products/${product.slug}`,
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
