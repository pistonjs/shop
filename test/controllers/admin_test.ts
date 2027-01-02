import { expect, test } from 'vitest'
import { createStore } from '../support/store_helper.js'
import { signInAsOwner } from '../support/store_access.js'

test('settings reject a taken address and keep submitted fields at the current address', async () => {
  const store = await createStore({ slug: 'quarrel', name: 'Quarrel' })
  const admin = await signInAsOwner(store)
  const otherStore = await createStore({ slug: 'linen-mill' })

  const response = await admin.patch('/admin/quarrel/settings', {
    slug: otherStore.slug,
    name: 'Quarrel Studio',
    tagline: 'New tagline.',
    currency: 'GBP',
    accentColor: '#f5d547',
  })

  await assertInvalid(response, 'slug', 'Already taken')
  const page = await response.text()
  expect(page).toContain('value="Quarrel Studio"')
  expect(page).toContain('value="linen-mill"')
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

test('settings refuse renaming to a reserved sample address while letting a sample store keep its own address', async () => {
  const visitorStore = await createStore({ slug: 'visitor-shop' })
  const visitorAdmin = await signInAsOwner(visitorStore)

  for (const reserved of ['quarrel', 'selvedge']) {
    const response = await visitorAdmin.patch('/admin/visitor-shop/settings', {
      slug: reserved,
      name: 'Visitor Shop',
      tagline: 'Custom goods.',
      currency: 'USD',
      accentColor: '#1d4e4f',
    })

    await assertInvalid(
      response,
      'slug',
      'This address is reserved for a sample store.',
    )
  }

  expect((await Store.findBy({ slug: 'visitor-shop' })).id).toBe(
    visitorStore.id,
  )

  const quarrel = await createStore({ slug: 'quarrel', name: 'Quarrel' })
  const quarrelAdmin = await signInAsOwner(quarrel)
  const keepOwn = await quarrelAdmin.patch('/admin/quarrel/settings', {
    slug: 'quarrel',
    name: 'Quarrel Tiles',
    tagline: 'Updated tagline.',
    currency: 'EUR',
    accentColor: '#1d4e4f',
  })
  assertRedirect(keepOwn, '/admin/quarrel/settings', 303)
})

test('a failed profile save keeps the new address and the old settings', async () => {
  const store = await createStore({
    slug: 'quarrel',
    name: 'Quarrel',
    currency: 'EUR',
  })
  const admin = await signInAsOwner(store)
  await runInObject(Store, store.id, (object) => {
    object.ctx.storage.sql.exec(`
      CREATE TRIGGER reject_profile_update BEFORE UPDATE ON store_profiles
      BEGIN
        SELECT RAISE(ABORT, 'Test profile write failure');
      END
    `)
  })

  const response = await admin.patch('/admin/quarrel/settings', {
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

test('admin updates order status and returns stock on cancel', async () => {
  const store = await createStore({ slug: 'quarrel', currency: 'EUR' })
  const admin = await signInAsOwner(store)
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

  const listResponse = await admin.get('/admin/quarrel')
  const listPage = await listResponse.text()
  expect(listResponse.status).toBe(200)
  expect(listPage).toContain('Your stores')
  expect(listPage).toContain('Sign out')
  expect(listPage).toContain('QRL-2001')

  const packResponse = await admin.post(`/admin/quarrel/orders/${orderId}`, {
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

  const cancelResponse = await admin.post(`/admin/quarrel/orders/${orderId}`, {
    _method: 'PATCH',
    status: 'cancelled',
  })
  assertRedirect(cancelResponse, `/admin/quarrel/orders/${orderId}`, 303)
  expect(
    await runInObject(Store, store.id, async () => ({
      status: (await Order.find(orderId)).status,
      stock: (await Product.find(productId)).stock,
    })),
  ).toEqual({ status: 'cancelled', stock: 5 })

  // Cancelling again does not return stock a second time.
  await admin.post(`/admin/quarrel/orders/${orderId}`, {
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
  const reopen = await admin.post(`/admin/quarrel/orders/${orderId}`, {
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
