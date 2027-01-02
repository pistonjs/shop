import { and, eq, gt, isNull, sql } from 'drizzle-orm'
import * as z from 'zod'

const purpose = 'store staff invitation'
const lifetimeMs = 7 * 24 * 60 * 60 * 1000

export const invitationEmail = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email())

export class Invitation extends ApplicationModel.fields({
  objectId: string().required(),
  email: string().required().check(invitationEmail),
  acceptedAt: datetime(),
  expiresAt: datetime().default(() => new Date(Date.now() + lifetimeMs)),
}) {
  static async fromToken(token: string): Promise<Invitation | null> {
    const invitation = await this.findBySignedToken(purpose, token)
    return invitation &&
      invitation.acceptedAt === null &&
      invitation.expiresAt.getTime() > Date.now()
      ? invitation
      : null
  }

  async link(origin: string): Promise<string> {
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
