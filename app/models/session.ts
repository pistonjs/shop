import { eq, lt } from 'drizzle-orm'

const cookieName = 'session'
const SESSION_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000

export class Session extends ApplicationModel.fields({
  user: belongsTo(() => User).required(),
  token: string().required().unique().hidden(),
}) {
  static async start(user: User, cookies: Cookies): Promise<void> {
    // Signing in again replaces the session of this browser.
    const existingToken = await cookies.signed.get(cookieName)
    if (existingToken !== undefined) {
      await db()
        .delete(Session.table)
        .where(eq(Session.table.token, existingToken))
    }

    // A restored database can reuse IDs. The cookie identifies a random token.
    const session = await Session.create({
      userId: user.id,
      token: crypto.randomUUID(),
    })

    await cookies.signed.set(cookieName, session.token, {
      expiresIn: '30 days',
    })
  }

  static async current(cookies: Cookies): Promise<Session | null> {
    const token = await cookies.signed.get(cookieName)
    if (token === undefined) return null

    const cutoff = new Date(Date.now() - SESSION_LIFETIME_MS)
    return Session.where({ token, createdAt: { gte: cutoff } })
      .include('user')
      .first()
  }

  /** Deletes sessions older than the 30-day cookie lifetime. */
  static async deleteExpired(): Promise<void> {
    const cutoff = new Date(Date.now() - SESSION_LIFETIME_MS)
    await db().delete(Session.table).where(lt(Session.table.createdAt, cutoff))
  }

  /** Signs the user out in every browser. */
  static async endAll(user: User): Promise<void> {
    await db().delete(Session.table).where(eq(Session.table.userId, user.id))
  }

  async end(cookies: Cookies): Promise<void> {
    await this.destroy()
    cookies.delete(cookieName)
  }
}
