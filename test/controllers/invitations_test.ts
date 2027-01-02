import { eq } from 'drizzle-orm'
import { expect, test, vi } from 'vitest'
import { signIn } from '../support/sign_in.js'
import { signInAsOwner } from '../support/store_access.js'
import { createStore } from '../support/store_helper.js'

const week = 7 * 24 * 60 * 60 * 1000

async function issueInvitation(email: string) {
  const store = await createStore({ slug: 'quarrel', name: 'Quarrel' })
  const owner = await signInAsOwner(store)
  assertRedirect(
    await owner.post('/admin/quarrel/members/invitations', { email }),
    '/admin/quarrel/members',
    303,
  )

  const invitation = await Invitation.where({ objectId: store.id }).first()
  if (!invitation) throw new Error('The owner did not create an invitation.')

  const page = await owner.get('/admin/quarrel/members')
  expectPrivate(page)
  const html = await page.text()
  expect(html).toContain('send it yourself')
  const url = /value="([^"]+\/invitations\/[^"]+)"/.exec(html)?.[1]
  if (!url)
    throw new Error('The owner did not receive a copyable invitation link.')

  const link = new URL(url)
  expect(link.search).toBe('')
  expect(link.hash).toBe('')
  expect(link.pathname).toMatch(/^\/invitations\/[\w-]+\.[\w-]+$/)

  return { owner, store, invitation, path: link.pathname }
}

function expectPrivate(response: Response): void {
  expect(response.headers.get('referrer-policy')).toBe('no-referrer')
  expect(response.headers.get('cache-control')).toBe('no-store')
}

test('a visitor with a 254-character email can sign up from an invitation and accept it by POST', async () => {
  const email = `${'a'.repeat(60)}+_-x@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(58)}.io`
  expect(email).toHaveLength(254)
  const { path, store, owner } = await issueInvitation(email.toUpperCase())
  const page = await request.get(path)
  expect(page.status).toBe(200)
  expectPrivate(page)
  expect(page.headers.get('set-cookie')).toBeNull()
  const html = await page.text()
  expect(html).toContain('join Quarrel as staff')
  expect(html).toContain(email)
  const returnTo = new URLSearchParams({ return_to: path })
  expect(html).toContain(`href="/sign-in?${returnTo}"`)
  expect(html).toContain(`href="/sign-up?${returnTo}"`)
  expect(await Membership.where({ objectId: store.id }).count()).toBe(1)

  const signInPage = await request.get(`/sign-in?${returnTo}`)
  const signUpLink = /href="(\/sign-up\?return_to=[^"]+)"/.exec(
    await signInPage.text(),
  )?.[1]
  if (!signUpLink)
    throw new Error('Sign-in did not carry the invitation to sign-up.')

  const signedOut = await request.post(path)
  assertRedirect(signedOut, `/sign-in?${returnTo}`, 303)
  expectPrivate(signedOut)

  const signedUp = await request.post(signUpLink, {
    email,
    password: 'sample password',
  })
  assertRedirect(signedUp, path, 303)
  const cookie = signedUp.headers.get('set-cookie')?.split(';')[0]
  if (!cookie) throw new Error('Sign-up did not set a session cookie.')
  const options = { headers: { cookie } }

  const ready = await request.get(path, {}, options)
  expect(ready.status).toBe(200)
  expect(await ready.text()).toContain(`action="${path}" method="post"`)
  const accepted = await request.post(path, {}, options)
  assertRedirect(accepted, '/admin/quarrel', 303)
  expectPrivate(accepted)
  expect((await request.get('/admin/quarrel', {}, options)).status).toBe(200)
  expect(
    (await request.get('/admin/quarrel/settings', {}, options)).status,
  ).toBe(403)
  const reused = await request.post(path, {}, options)
  expect(reused.status).toBe(404)
  expectPrivate(reused)
  expect((await request.get(path, {}, options)).status).toBe(404)

  const user = await User.where({ email }).first()
  if (!user) throw new Error('The invited person did not sign up.')
  expect(
    await Membership.where({
      objectId: store.id,
      userId: user.id,
      role: 'staff',
    }).count(),
  ).toBe(1)
  expect(await (await owner.get('/admin/quarrel/members')).text()).toContain(
    'There are no open invitations.',
  )
})

test('the invited email is visible only to a browser that holds the valid link', async () => {
  const email = 'invitee@example.com'
  const { path, store } = await issueInvitation(email)
  const user = await UserFactory.create()
  const stranger = await signIn(user)

  for (const response of [
    await stranger.get('/invitations/1'),
    await stranger.post(`${path}changed`),
  ]) {
    expect(response.status).toBe(404)
    expectPrivate(response)
    expect(await response.text()).not.toContain(email)
  }

  const wrongAccount = await stranger.get(path)
  expect(wrongAccount.status).toBe(403)
  const html = await wrongAccount.text()
  expect(html).toContain('href="/account">Your stores</a>')
  expect(html).toContain('Sign out')
  expect(html).toContain(
    `You are signed in as ${user.email}. Sign in or sign up as ${email} to accept this invitation.`,
  )
  expect((await stranger.post(path)).status).toBe(403)
  expect(await Membership.where({ objectId: store.id }).count()).toBe(1)
})

test('cancellation invalidates a link even after it was opened', async () => {
  const user = await UserFactory.create()
  const { path, invitation, owner, store } = await issueInvitation(user.email)
  const browser = await signIn(user)
  expect((await browser.get(path)).status).toBe(200)

  assertRedirect(
    await owner.delete(`/admin/quarrel/members/invitations/${invitation.id}`),
    '/admin/quarrel/members',
    303,
  )
  expect((await browser.post(path)).status).toBe(404)
  expect((await request.get(path)).status).toBe(404)
  expect(
    await Membership.where({ objectId: store.id, userId: user.id }).count(),
  ).toBe(0)
})

test('only one of two concurrent accepts succeeds', async () => {
  const user = await UserFactory.create()
  const { path, invitation, store } = await issueInvitation(user.email)
  const browser = await signIn(user)

  const responses = await Promise.all([browser.post(path), browser.post(path)])
  expect(responses.map((response) => response.status).sort()).toEqual([
    303, 404,
  ])
  expect(
    await Membership.where({ objectId: store.id, userId: user.id }).count(),
  ).toBe(1)
  await invitation.reload()
  expect(invitation.acceptedAt).toBeInstanceOf(Date)
})

test('only one of acceptance and cancellation succeeds when they race', async () => {
  const user = await UserFactory.create()
  const { path, invitation, owner, store } = await issueInvitation(user.email)
  const browser = await signIn(user)

  const [accept, cancel] = await Promise.all([
    browser.post(path),
    owner.delete(`/admin/quarrel/members/invitations/${invitation.id}`),
  ])
  expect([accept.status, cancel.status].sort()).toEqual([303, 404])
  expect(
    await Membership.where({ objectId: store.id, userId: user.id }).count(),
  ).toBe(accept.status === 303 ? 1 : 0)
  expect((await browser.get(path)).status).toBe(404)
})

test('the invitation expires after seven days and can then be issued again', async () => {
  const email = 'invitee@example.com'
  const user = await UserFactory.create({ email })
  const beforeCreation = Date.now()
  const { path, invitation, owner } = await issueInvitation(email)
  expect(invitation.expiresAt.getTime()).toBeGreaterThanOrEqual(
    beforeCreation + week,
  )
  expect(invitation.expiresAt.getTime()).toBeLessThanOrEqual(Date.now() + week)

  const clock = vi
    .spyOn(Date, 'now')
    .mockReturnValue(invitation.expiresAt.getTime())
  try {
    const response = await request.get(path)
    expect(response.status).toBe(404)
    expect(await response.text()).not.toContain(email)
  } finally {
    clock.mockRestore()
  }

  // The token is still signed for seven days, but the row decides when it expires.
  await db()
    .update(Invitation.table)
    .set({ expiresAt: new Date(0) })
    .where(eq(Invitation.table.id, invitation.id))
  const page = await owner.get('/admin/quarrel/members')
  expect(await page.text()).not.toContain(email)
  expect((await request.get(path)).status).toBe(404)
  expect(await invitation.accept(user)).toBe(false)

  assertRedirect(
    await owner.post('/admin/quarrel/members/invitations', { email }),
    '/admin/quarrel/members',
    303,
  )
  expect(await Invitation.where({ email }).count()).toBe(1)
})

test('only 20 invitations can be open', async () => {
  const { store, owner } = await issueInvitation('open@example.com')
  for (let index = 0; index < 18; index++) {
    await InvitationFactory.create({ objectId: store.id })
  }
  await InvitationFactory.create({
    objectId: store.id,
    expiresAt: new Date(0),
  })
  await InvitationFactory.create({
    objectId: store.id,
    acceptedAt: new Date(),
  })
  const path = '/admin/quarrel/members/invitations'
  assertRedirect(
    await owner.post(path, { email: 'first@example.com' }),
    '/admin/quarrel/members',
    303,
  )

  const limited = await owner.post(path, { email: 'second@example.com' })
  expect(limited.status).toBe(422)
  expect(await limited.text()).toContain(
    'A store can have up to 20 open invitations.',
  )
  expect(
    await Invitation.where({
      objectId: store.id,
      acceptedAt: null,
      expiresAt: { gt: new Date() },
    }).count(),
  ).toBe(20)

  await assertInvalid(
    await owner.post(path, { email: 'OPEN@EXAMPLE.COM' }),
    'email',
    'This person already has an open invitation.',
  )
})

test.each(['2.5', 'missing', '9999'])(
  'member and invitation actions return 404 for ID %s',
  async (id) => {
    const { owner } = await issueInvitation('invitee@example.com')
    for (const path of ['members', 'members/invitations']) {
      const response = await owner.delete(`/admin/quarrel/${path}/${id}`)
      expect(response.status).toBe(404)
      expect(response.headers.get('cache-control')).toBe('no-store')
      const page = await response.text()
      expect(page).toContain('<title>Not found. | Piston shop</title>')
      expect(page).toContain('href="/account">Your stores</a>')
    }
  },
)

test('the invitation form rejects an email longer than 254 characters', async () => {
  const { owner } = await issueInvitation('invitee@example.com')
  const email = `${'a'.repeat(243)}@example.com`
  const response = await owner.post('/admin/quarrel/members/invitations', {
    email,
  })
  await assertInvalid(response, 'email')
})
