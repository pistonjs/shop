import * as z from 'zod'
import { and, eq, isNull, lte } from 'drizzle-orm'

const memberId = z.object({ id: z.int().positive() })

export class AdminMembersController extends AdminController {
  static override ownerOnly = true

  async index(): Promise<Response> {
    return this.membersPage(this.form(StaffInviteForm))
  }

  async invite(): Promise<Response> {
    const { email } = await this.params.parse(StaffInviteForm)
    const objectId = Store.current().id
    const user = await User.where({ email }).first()
    if (
      user &&
      (await Membership.where({ objectId, userId: user.id }).first())
    ) {
      throw new InvalidInput({ email: ['This person is already a member.'] })
    }

    const invitations = Invitation.table
    await db()
      .delete(invitations)
      .where(
        and(
          eq(invitations.objectId, objectId),
          eq(invitations.email, email),
          isNull(invitations.acceptedAt),
          lte(invitations.expiresAt, new Date()),
        ),
      )
    await Invitation.create({ objectId, email })

    return this.redirect(
      pathTo(AdminMembersController, 'index', this.params.store),
    )
  }

  async destroy(): Promise<Response> {
    const { id } = await this.params.parse(memberId)
    const member = await Membership.where({
      id,
      objectId: Store.current().id,
      role: 'staff',
    }).first()
    if (!member) throw new RouteNotFound()

    await member.destroy()
    return this.redirect(
      pathTo(AdminMembersController, 'index', this.params.store),
    )
  }

  async cancel(): Promise<Response> {
    const { id } = await this.params.parse(memberId)
    const invitations = Invitation.table
    const [cancelled] = await db()
      .delete(invitations)
      .where(
        and(
          eq(invitations.id, id),
          eq(invitations.objectId, Store.current().id),
          isNull(invitations.acceptedAt),
        ),
      )
      .returning({ id: invitations.id })
    if (!cancelled) throw new RouteNotFound()

    return this.redirect(
      pathTo(AdminMembersController, 'index', this.params.store),
    )
  }

  override async rescue(error: unknown): Promise<Response> {
    if (
      this.wantsHtml &&
      (error instanceof InvalidInput || error instanceof RecordInvalid)
    ) {
      return this.membersPage(this.form(StaffInviteForm, error), 422)
    }

    return super.rescue(error)
  }

  private async membersPage(
    form: Form<StaffInviteForm>,
    status: 200 | 422 = 200,
  ): Promise<Response> {
    const objectId = Store.current().id
    const [members, invitations] = await Promise.all([
      Membership.where({ objectId }).include('user'),
      Invitation.where({
        objectId,
        acceptedAt: null,
        expiresAt: { gt: new Date() },
      }),
    ])
    const { origin } = new URL(this.c.req.url)
    const links = await Promise.all(
      invitations.map(async (invite) => ({
        id: invite.id,
        email: invite.email,
        link: await invite.link(origin),
      })),
    )

    this.c.header('Referrer-Policy', 'no-referrer')

    return this.render(
      AdminMembersPage,
      {
        ...(await this.adminPage()),
        form,
        members: members.map(({ id, role, user }) => ({
          id,
          role,
          email: user.email,
        })),
        invitations: links,
      },
      { status },
    )
  }
}
