export class AdminMembersController extends StoreMembersController {
  async index(): Promise<Response> {
    return this.membersPage(this.form(StaffInviteForm))
  }

  async destroy(): Promise<Response> {
    const member = await Membership.where({
      objectId: Store.current().id,
      role: 'staff',
    }).find(this.params.id)

    await member.destroy()
    return this.redirect(
      pathTo(AdminMembersController, 'index', this.params.store),
    )
  }
}
