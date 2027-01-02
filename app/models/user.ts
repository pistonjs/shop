import * as z from 'zod'

export class User extends ApplicationModel.fields({
  email: string().required().unique().check(z.email().toLowerCase()),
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
        throw new InvalidInput({ base: ['You can own up to 3 stores.'] })
      }

      throw error
    }
  }
}

function hasOwnerLimit(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.message.includes('Shop owner limit') || hasOwnerLimit(error.cause))
  )
}
