import { expect, test } from 'vitest'
import { createStore } from '../support/store_helper.js'
import { signInAsOwner } from '../support/store_access.js'

test('GET / lists active stores and offers sign-in to visitors', async () => {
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
  expect(page).toContain('href="/sign-in">Sign in</a>')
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

test('the signed-in home page links to the account and offers sign-out', async () => {
  const admin = await signInAsOwner(await createStore({ slug: 'quarrel' }))
  const response = await admin.get('/')
  const page = await response.text()

  expect(response.status).toBe(200)
  expect(page).toContain('href="/account">Your stores</a>')
  expect(page).toContain('Sign out')
  expect(page).not.toContain('href="/admin/')
})

test('the home page uses the new address before the settings job runs', async () => {
  const store = await createStore({ slug: 'quarrel', name: 'Quarrel' })
  await createStore({ slug: 'unlisted' })
  await runInObject(Store, store.id, async () => {
    await ProductFactory.create({ status: 'active' })
    await PublishListingJob.later()
  })
  await runJobs()

  const admin = await signInAsOwner(store)
  const response = await admin.patch('/admin/quarrel/settings', {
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
  expect(page).not.toContain('href="/stores/quarrel"')
  expect(page).not.toContain('href="/stores/unlisted"')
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
  await runInObject(Store, store.id, async () => {
    await ProductFactory.create({ status: 'active' })
    await PublishListingJob.later()
  })
  await runJobs()

  const home = await request.get('/')
  expect(home.status).toBe(200)
  const page = await home.text()
  expect(page).toContain('href="/stores/listed"')
  expect(page).not.toContain('href="/stores/unlisted-')
})

test('the home page lists the newest 50 active listings and skips a missing store', async () => {
  for (let index = 0; index < 53; index++) {
    const slug = `listed-${index}`
    const uuid = crypto.randomUUID()
    const state = index === 51 ? 'deleting' : 'ready'
    await RegisteredObject.create({
      objectClass: 'Store',
      uuid,
      lookup: JSON.stringify({ slug }),
      lookupKey: JSON.stringify(['Store', [['slug', slug]]]),
      state,
    })
    await StoreListingFactory.create({
      objectId: uuid,
      productCount: index === 52 ? 0 : 1,
    })
  }

  const page = await (await request.get('/')).text()
  expect(page).toContain('href="/stores/listed-50"')
  expect(page).toContain('href="/stores/listed-2"')
  expect(page.indexOf('href="/stores/listed-50"')).toBeLessThan(
    page.indexOf('href="/stores/listed-2"'),
  )
  for (const index of [0, 1, 51, 52]) {
    expect(page).not.toContain(`href="/stores/listed-${index}"`)
  }
})
