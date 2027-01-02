export class AccountsController extends ApplicationController {
  async show(): Promise<Response> {
    const memberships = await Membership.where({ userId: this.user.id })
    const stores = await Promise.all(
      memberships.map(async ({ objectId, role }) => {
        try {
          const store = await Store.find(objectId)
          const name = await store.profileName()
          if (name === null) return null

          return { name, slug: store.lookup.slug, role }
        } catch (error) {
          if (error instanceof RecordNotFound) return null
          throw error
        }
      }),
    )

    return this.render(AccountPage, {
      stores: stores.filter((store) => store !== null),
    })
  }
}
