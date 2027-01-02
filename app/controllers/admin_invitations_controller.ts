export class AdminInvitationsController extends StoreMembersController {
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

    await Invitation.issue(objectId, email)

    return this.redirect(
      pathTo(AdminMembersController, 'index', this.params.store),
    )
  }

  async cancel(): Promise<Response> {
    await Invitation.cancel(Store.current().id, this.params.id)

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
}
