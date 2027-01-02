import { routesOf } from '@pistonjs/core/routing'
import { expect, test } from 'vitest'
import app from '../../config/routes.js'
import { signIn } from '../support/sign_in.js'
import { signInAsOwner } from '../support/store_access.js'
import { createStore } from '../support/store_helper.js'

const controllerModules = import.meta.glob(
  '../../app/controllers/*_controller.ts',
  { eager: true },
)

test('every admin route requires a current membership', async () => {
  const store = await createStore({ slug: 'quarrel' })
  const owner = await signInAsOwner(store)
  const stranger = await signIn(await UserFactory.create())
  const removedUser = await UserFactory.create()
  const member = await MembershipFactory.create({
    objectId: store.id,
    userId: removedUser.id,
  })
  const removed = await signIn(removedUser)
  const staff = await UserFactory.create()
  const staffMember = await MembershipFactory.create({
    objectId: store.id,
    userId: staff.id,
  })
  const invitation = await InvitationFactory.create({ objectId: store.id })
  const ids = await runInObject(Store, store.id, async () => ({
    orders: (await OrderFactory.create()).id,
    products: (await ProductFactory.create()).id,
    categories: (await CategoryFactory.create()).id,
  }))

  expect((await removed.get('/admin/quarrel')).status).toBe(200)
  assertRedirect(
    await owner.delete(`/admin/quarrel/members/${member.id}`),
    '/admin/quarrel/members',
    303,
  )

  const adminRoutes = routesOf(app)?.filter(
    ({ path }) => path === '/admin' || path.startsWith('/admin/'),
  )
  if (!adminRoutes?.length) throw new Error('No admin routes were found.')

  const controllers = new Map(
    Object.values(controllerModules).flatMap((module) =>
      Object.entries(module as Record<string, unknown>),
    ),
  )
  for (const route of adminRoutes) {
    const controller =
      'controller' in route ? controllers.get(route.controller) : undefined
    expect(
      typeof controller === 'function' &&
        controller.prototype instanceof AdminController,
      route.path,
    ).toBe(true)

    const path = route.path.replace(':store', store.slug)
    const segments = path.split('/')
    const routeIds: Readonly<Record<string, number>> = {
      ...ids,
      members: staffMember.id,
      invitations: invitation.id,
    }
    const id = routeIds[segments[segments.indexOf(':id') - 1] ?? '']
    const address = id === undefined ? path : path.replace(':id', String(id))
    expect(address, route.path).not.toContain(':')

    const method = route.method.toLowerCase()
    if (
      method !== 'get' &&
      method !== 'post' &&
      method !== 'patch' &&
      method !== 'delete' &&
      method !== 'put'
    ) {
      throw new Error(`Add a request for ${route.method} ${route.path}.`)
    }

    const signIn =
      method === 'get'
        ? `/sign-in?${new URLSearchParams({ return_to: address })}`
        : '/sign-in'
    const label = `${route.method} ${address}`
    const signedOut = await request[method](address)
    assertRedirect(signedOut, signIn, method === 'get' ? 302 : 303)

    expect((await stranger[method](address)).status, label).toBe(404)
    expect((await removed[method](address)).status, label).toBe(404)
  }
})

test('staff can open operational pages and cannot use owner actions', async () => {
  const store = await createStore({ slug: 'quarrel' })
  const owner = await signInAsOwner(store)
  const staff = await UserFactory.create()
  await MembershipFactory.create({ objectId: store.id, userId: staff.id })
  const browser = await signIn(staff)

  for (const path of ['', '/products', '/categories']) {
    const response = await browser.get(`/admin/quarrel${path}`)
    expect(response.status).toBe(200)
    const page = await response.text()
    expect(page).not.toContain('href="/admin/quarrel/settings"')
    expect(page).not.toContain('href="/admin/quarrel/members"')
  }

  for (const response of await Promise.all([
    browser.get('/admin/quarrel/settings'),
    browser.patch('/admin/quarrel/settings'),
    browser.get('/admin/quarrel/members'),
    browser.post('/admin/quarrel/members/invitations'),
    browser.delete('/admin/quarrel/members/1'),
    browser.delete('/admin/quarrel/members/invitations/1'),
  ])) {
    expect(response.status).toBe(403)
  }
  const membership = await Membership.where({
    role: 'owner',
    objectId: store.id,
  }).first()
  if (!membership) throw new Error('Store owner was not created.')
  expect(
    (await owner.delete(`/admin/quarrel/members/${membership.id}`)).status,
  ).toBe(404)
  expect(await Membership.where({ objectId: store.id }).count()).toBe(2)
})

test('renaming a store preserves its members and updates their account links', async () => {
  const store = await createStore({ slug: 'quarrel' })
  const owner = await signInAsOwner(store)
  const staff = await UserFactory.create()
  await MembershipFactory.create({ objectId: store.id, userId: staff.id })
  const browser = await signIn(staff)

  assertRedirect(
    await owner.patch('/admin/quarrel/settings', {
      name: 'Quarrel Studio',
      slug: 'quarrel-studio',
      tagline: store.tagline,
      currency: store.currency,
      accentColor: store.accentColor,
    }),
    '/admin/quarrel-studio/settings',
    303,
  )

  expect((await browser.get('/admin/quarrel')).status).toBe(404)
  expect((await browser.get('/admin/quarrel-studio')).status).toBe(200)
  expect((await owner.get('/admin/quarrel-studio/members')).status).toBe(200)
  const account = await browser.get('/account')
  const page = await account.text()
  expect(page).toContain(
    'href="/admin/quarrel-studio">Quarrel Studio admin</a>',
  )
  expect(page).toContain('<span class="status-badge">Staff</span>')
})
