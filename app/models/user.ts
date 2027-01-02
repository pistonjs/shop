import { emailSchema } from '../../lib/validation.js'

export const ownedStoreLimit = 3
export const ownedStoreLimitMessage = `You can own up to ${ownedStoreLimit} stores.`

export class User extends ApplicationModel.fields({
  email: string().required().unique().check(emailSchema),
  password: password().required(),
}) {
  sessions = hasMany(() => Session, { onDelete: 'delete' })

  async openStore({
    name,
    slug,
  }: {
    name: string
    slug: string
  }): Promise<void> {
    const ownedStores = await Membership.where({
      userId: this.id,
      role: 'owner',
    }).count()
    if (ownedStores >= ownedStoreLimit) {
      throw new InvalidInput({ base: [ownedStoreLimitMessage] })
    }

    const store = await Store.create({ slug })

    try {
      await Membership.create({
        userId: this.id,
        objectId: store.id,
        role: 'owner',
      })
      await store.initialize(name)
    } catch (error) {
      try {
        await store.destroy()
      } catch (cleanupError) {
        throw new AggregateError(
          [error, cleanupError],
          'Could not finish creating or remove the store.',
          { cause: cleanupError },
        )
      }

      if (hasOwnerLimit(error)) {
        throw new InvalidInput({ base: [ownedStoreLimitMessage] })
      }

      throw error
    }
  }
}

// The memberships_owner_limit trigger enforces the cap on concurrent inserts.
function hasOwnerLimit(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.message.includes('Shop owner limit') || hasOwnerLimit(error.cause))
  )
}
