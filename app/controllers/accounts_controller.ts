import { ownedStoreLimit } from '../models/user.js'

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

    const ownedStores = memberships.filter(
      ({ role }) => role === 'owner',
    ).length
    return this.render(AccountPage, {
      email: this.user.email,
      canCreateStore: ownedStores < ownedStoreLimit,
      passwordChanged: this.c.req.query('password') === 'changed',
      stores: stores.filter((store) => store !== null),
    })
  }
}
