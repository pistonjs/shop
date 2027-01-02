import { eq } from 'drizzle-orm'
import { expect, test } from 'vitest'
import { signIn } from '../support/sign_in.js'

const DAY_MS = 24 * 60 * 60 * 1000

test('deleting a user deletes their sessions', async () => {
  const user = await UserFactory.create()
  const session = await SessionFactory.create({ userId: user.id })

  expect(session.toJSON()).not.toHaveProperty('token')
  await user.destroy()
  expect(await Session.count()).toBe(0)
})

test('a session older than 30 days stops working server-side even while its row stays in D1', async () => {
  const user = await UserFactory.create()
  const browser = await signIn(user)
  const session = await Session.where({ userId: user.id }).first()
  if (!session) throw new Error('Expected signIn to create a session.')

  await db()
    .update(Session.table)
    .set({ createdAt: new Date(Date.now() - 29 * DAY_MS) })
    .where(eq(Session.table.id, session.id))
  expect((await browser.get('/account')).status).toBe(200)

  await db()
    .update(Session.table)
    .set({ createdAt: new Date(Date.now() - 31 * DAY_MS) })
    .where(eq(Session.table.id, session.id))
  assertRedirect(
    await browser.get('/account'),
    '/sign-in?return_to=%2Faccount',
    302,
  )
  expect((await browser.json.get('/account')).status).toBe(401)
})
