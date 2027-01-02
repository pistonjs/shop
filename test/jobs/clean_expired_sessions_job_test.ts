import { eq } from 'drizzle-orm'
import { expect, test } from 'vitest'

const DAY_MS = 24 * 60 * 60 * 1000

test('CleanExpiredSessionsJob deletes sessions older than 30 days and keeps recent ones', async () => {
  const user = await UserFactory.create()
  const expired = await SessionFactory.create({ userId: user.id })
  const active = await SessionFactory.create({ userId: user.id })

  await db()
    .update(Session.table)
    .set({ createdAt: new Date(Date.now() - 31 * DAY_MS) })
    .where(eq(Session.table.id, expired.id))
  await db()
    .update(Session.table)
    .set({ createdAt: new Date(Date.now() - 29 * DAY_MS) })
    .where(eq(Session.table.id, active.id))

  await CleanExpiredSessionsJob.now()

  expect(await Session.where({ id: expired.id }).first()).toBeNull()
  expect(await Session.where({ id: active.id }).first()).not.toBeNull()
})
