import { expect, test } from 'vitest'
import { signIn } from '../support/sign_in.js'
import { createStore } from '../support/store_helper.js'

test('a signed-in person can create a store and open its empty storefront', async () => {
  assertRedirect(
    await request.get('/account'),
    '/sign-in?return_to=%2Faccount',
    302,
  )
  const user = await UserFactory.create()
  const browser = await signIn(user)

  const createPage = await browser.get('/account/stores/new')
  expect(createPage.status).toBe(200)
  expect(createPage.headers.get('cache-control')).toBe('no-store')
  expect(await createPage.text()).toContain('>Create a store</button>')
  assertRedirect(
    await browser.post('/account/stores', {
      name: 'New shop',
      slug: 'new-shop',
    }),
    '/admin/new-shop/products',
    303,
  )

  const store = await Store.findBy({ slug: 'new-shop' })
  expect(
    await Membership.where({
      objectId: store.id,
      userId: user.id,
      role: 'owner',
    }).count(),
  ).toBe(1)
  const products = await browser.get('/admin/new-shop/products')
  expect(products.status).toBe(200)
  expect(await products.text()).toContain(
    'Your store appears on the home page once it has an active product.',
  )
  const account = await browser.get('/account')
  expect(account.headers.get('cache-control')).toBe('no-store')
  const html = await account.text()
  expect(html).toContain(`Signed in as ${user.email}.`)
  expect(html).toContain('href="/account" aria-current="page">Your stores</a>')
  expect(html).toContain('<table class="admin-table">')
  expect(html).toContain('href="/admin/new-shop">New shop admin</a>')
  expect(html).toContain('<span class="status-badge">Owner</span>')
  expect(html).toContain('href="/stores/new-shop">View New shop</a>')

  const storefront = await request.get('/stores/new-shop')
  expect(storefront.status).toBe(200)
  expect(await storefront.text()).toContain(
    'There are no active products in New shop right now.',
  )
  expect(await (await request.get('/')).text()).not.toContain(
    'href="/stores/new-shop"',
  )

  await runInObject(Store, store.id, async () => {
    await ProductFactory.create({ status: 'active' })
    await PublishListingJob.later()
  })
  await runJobs()

  expect(await (await request.get('/')).text()).toContain(
    'href="/stores/new-shop"',
  )
})

test('a taken address leaves the original store and owner intact', async () => {
  const store = await createStore({ slug: 'cobalt-tiles' })
  const initialOwner = await UserFactory.create()
  await MembershipFactory.create({
    objectId: store.id,
    userId: initialOwner.id,
    role: 'owner',
  })
  const newOwner = await UserFactory.create()
  const browser = await signIn(newOwner)

  const response = await browser.post('/account/stores', {
    name: 'New shop',
    slug: 'cobalt-tiles',
  })
  await assertInvalid(response, 'slug', 'Already taken')
  const page = await response.text()
  expect(page).toContain('value="New shop"')
  expect(page).toMatch(
    /aria-describedby="[^"]*store-address-hint[^"]*error[^"]*"/,
  )
  expect((await Store.findBy({ slug: 'cobalt-tiles' })).id).toBe(store.id)
  expect(await Membership.where({ userId: newOwner.id }).count()).toBe(0)
  expect(await RegisteredObject.count()).toBe(1)
})

test.each(['quarrel', 'selvedge'])(
  'visitors cannot create a store with the reserved sample address %s',
  async (slug) => {
    const user = await UserFactory.create()
    const browser = await signIn(user)

    const response = await browser.post('/account/stores', {
      name: 'My shop',
      slug,
    })

    await assertInvalid(
      response,
      'slug',
      'This address is reserved for a sample store.',
    )
    expect(await RegisteredObject.count()).toBe(0)
    expect(await Membership.count()).toBe(0)
  },
)

test('concurrent requests enforce the three-store ownership limit in D1', async () => {
  const user = await UserFactory.create()
  const browser = await signIn(user)
  const staffStore = await createStore({ slug: 'staff-store' })
  await MembershipFactory.create({ objectId: staffStore.id, userId: user.id })

  const responses = await Promise.all(
    [1, 2, 3, 4].map((index) =>
      browser.post('/account/stores', {
        name: `Shop ${index}`,
        slug: `shop-${index}`,
      }),
    ),
  )

  expect(responses.map((response) => response.status).sort()).toEqual([
    303, 303, 303, 422,
  ])
  const limited = responses.find((response) => response.status === 422)
  expect(await limited?.text()).toContain('You can own up to 3 stores.')
  expect(
    await Membership.where({ userId: user.id, role: 'owner' }).count(),
  ).toBe(3)
  expect(await RegisteredObject.count()).toBe(4)

  const taken = await browser.post('/account/stores', {
    name: 'Taken shop',
    slug: staffStore.slug,
  })
  // The ownership check takes priority over reserving a duplicate address.
  expect(taken.status).toBe(422)
  expect(await taken.text()).toContain('You can own up to 3 stores.')
  expect(await RegisteredObject.count()).toBe(4)

  const page = await (await browser.get('/account')).text()
  expect(page).toContain('You can own up to 3 stores.')
  expect(page).not.toContain('href="/account/stores/new"')
})

test('a failed profile write removes the store and owner so the address can be reused', async () => {
  const user = await UserFactory.create()
  const browser = await signIn(user)
  const input = { name: 'Retry shop', slug: 'retry-shop' }

  await expect(
    user.openStore({ ...input, name: 'x'.repeat(81) }),
  ).rejects.toBeInstanceOf(RecordInvalid)
  expect(await Membership.count()).toBe(0)
  expect(await RegisteredObject.count()).toBe(0)
  expect((await request.get('/stores/retry-shop')).status).toBe(404)

  assertRedirect(
    await browser.post('/account/stores', input),
    '/admin/retry-shop/products',
    303,
  )
  expect(
    await Membership.where({ userId: user.id, role: 'owner' }).count(),
  ).toBe(1)
})

test('an unfinished store does not break the account page or storefront', async () => {
  const user = await UserFactory.create()
  await user.openStore({ name: 'Finished shop', slug: 'finished-shop' })
  const unfinished = await Store.create({ slug: 'unfinished-shop' })
  await Membership.create({
    userId: user.id,
    objectId: unfinished.id,
    role: 'owner',
  })

  const browser = await signIn(user)
  const account = await browser.get('/account')
  expect(account.status).toBe(200)
  const html = await account.text()
  expect(html).toContain('Finished shop admin')
  expect(html).not.toContain('unfinished-shop')
  expect((await browser.get('/admin/unfinished-shop')).status).toBe(404)
  expect((await request.get('/stores/unfinished-shop')).status).toBe(404)
})
