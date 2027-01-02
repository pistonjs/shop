export abstract class StoreMembersController extends AdminController {
  static before: Before = [[AdminController.requireOwner]]

  protected async membersPage(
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
