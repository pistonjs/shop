import { and, eq, gt, isNull, lte, sql } from 'drizzle-orm'
import { emailSchema } from '../../lib/validation.js'

const purpose = 'store staff invitation'
const lifetimeMs = 7 * 24 * 60 * 60 * 1000

const openLimit = 20

export class Invitation extends ApplicationModel.fields({
  objectId: string().required(),
  email: string().required().check(emailSchema),
  acceptedAt: datetime(),
  expiresAt: datetime().default(() => new Date(Date.now() + lifetimeMs)),
}) {
  static async issue(objectId: string, email: string): Promise<void> {
    const now = new Date()
    const invitations = this.table
    const pending = this.where({ objectId, acceptedAt: null })

    // An expired invitation would still block a new one for the same email.
    await db()
      .delete(invitations)
      .where(
        and(
          eq(invitations.objectId, objectId),
          eq(invitations.email, email),
          isNull(invitations.acceptedAt),
          lte(invitations.expiresAt, now),
        ),
      )

    if (await pending.where({ email }).first()) {
      throw new InvalidInput({
        email: ['This person already has an open invitation.'],
      })
    }

    if (
      (await pending.where({ expiresAt: { gt: now } }).count()) >= openLimit
    ) {
      throw new InvalidInput({
        base: [`A store can have up to ${openLimit} open invitations.`],
      })
    }

    await this.create({ objectId, email })
  }

  static async cancel(objectId: string, id: string): Promise<void> {
    const invitation = await this.where({ objectId, acceptedAt: null }).find(id)
    const invitations = this.table
    const [cancelled] = await db()
      .delete(invitations)
      .where(
        and(eq(invitations.id, invitation.id), isNull(invitations.acceptedAt)),
      )
      .returning({ id: invitations.id })
    if (!cancelled) throw new RecordNotFound(this.name, id)
  }

  static async fromToken(token: string): Promise<Invitation | null> {
    const invitation = await this.findBySignedToken(purpose, token)
    return invitation &&
      invitation.acceptedAt === null &&
      invitation.expiresAt.getTime() > Date.now()
      ? invitation
      : null
  }

  async link(origin: string): Promise<string> {
    // Showing the link again does not extend the invitation's stored expiry.
    const token = await this.signedToken(purpose, { expiresIn: '7 days' })
    const path = pathTo(InvitationsController, 'show', token)
    return new URL(path, origin).href
  }

  async accept(user: User): Promise<boolean> {
    const now = new Date()
    const invitations = Invitation.table
    const memberships = Membership.table
    const open = and(
      eq(invitations.id, this.id),
      eq(invitations.email, user.email),
      isNull(invitations.acceptedAt),
      gt(invitations.expiresAt, now),
    )
    const database = db()

    // Both statements see the same open invitation, and D1 commits them together.
    const [, accepted] = await database.batch([
      database
        .insert(memberships)
        .select(
          database
            .select({
              id: sql<number>`null`.as('id'),
              userId: sql<number>`${user.id}`.as('userId'),
              objectId: invitations.objectId,
              role: sql<string>`'staff'`.as('role'),
              createdAt: sql<number>`${now.getTime()}`.as('createdAt'),
              updatedAt: sql<number>`${now.getTime()}`.as('updatedAt'),
            })
            .from(invitations)
            .where(open),
        )
        .onConflictDoNothing({
          target: [memberships.userId, memberships.objectId],
        }),
      database
        .update(invitations)
        .set({ acceptedAt: now, updatedAt: now })
        .where(open)
        .returning({ id: invitations.id }),
    ])

    return accepted.length === 1
  }
}
