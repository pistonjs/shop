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

  expect((await browser.get('/account/stores/new')).status).toBe(200)
  assertRedirect(
    await browser.post('/account/stores', {
      name: 'New shop',
      slug: 'new-shop',
    }),
    '/admin/new-shop',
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
  expect((await browser.get('/admin/new-shop')).status).toBe(200)
  const account = await browser.get('/account')
  expect(await account.text()).toContain(
    'href="/admin/new-shop">New shop admin</a> (Owner)',
  )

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
  const store = await createStore({ slug: 'quarrel' })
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
    slug: 'quarrel',
  })
  await assertInvalid(response, 'slug', 'Already taken')
  expect(await response.text()).toContain('value="New shop"')
  expect((await Store.findBy({ slug: 'quarrel' })).id).toBe(store.id)
  expect(await Membership.where({ userId: newOwner.id }).count()).toBe(0)
  expect(await RegisteredObject.count()).toBe(1)
})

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
  await assertInvalid(taken, 'slug', 'Already taken')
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
    '/admin/retry-shop',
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
