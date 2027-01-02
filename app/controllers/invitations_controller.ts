import { authPath } from '../../lib/auth_destination.js'

export class InvitationsController extends ApplicationController {
  static skipBefore: Before = [[AuthenticatedController.requireUser]]

  async show(): Promise<Response> {
    const invitation = await this.invitation()
    return this.invitationPage(invitation, await this.findUser())
  }

  async accept(): Promise<Response> {
    const invitation = await this.invitation()
    const user = await this.findUser()
    if (!user) {
      if (!this.wantsHtml) throw new NotSignedIn()

      const path = pathTo(InvitationsController, 'show', this.params.token)
      return this.redirect(authPath(pathTo(SessionsController, 'new'), path))
    }
    if (user.email !== invitation.email)
      return this.invitationPage(invitation, user)

    if (!(await invitation.accept(user))) throw new InvitationUnavailable()

    const store = await Store.find(invitation.objectId)
    return this.redirect(
      pathTo(AdminOrdersController, 'index', store.lookup.slug),
    )
  }

  private async invitation(): Promise<Invitation> {
    const invitation = await Invitation.fromToken(this.params.token)
    if (!invitation) throw new InvitationUnavailable()

    return invitation
  }

  private async invitationPage(
    invitation: Invitation,
    user: User | null,
  ): Promise<Response> {
    const store = await Store.find(invitation.objectId)
    const storeName = await store.profileName()
    if (storeName === null) throw new InvitationUnavailable()

    return this.render(
      StoreInvitationPage,
      {
        storeName,
        path: pathTo(InvitationsController, 'show', this.params.token),
        invitedEmail: invitation.email,
        userEmail: user?.email,
      },
      { status: user && user.email !== invitation.email ? 403 : 200 },
    )
  }
}
