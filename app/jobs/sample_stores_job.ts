import * as z from 'zod'
import { quarrel } from '../../db/sample_stores/quarrel.js'
import { selvedge } from '../../db/sample_stores/selvedge.js'
import {
  SAMPLE_OWNER_EMAIL,
  SAMPLE_STAFF_EMAIL,
  SAMPLE_STORE_SLUGS,
} from '../../lib/sample_stores.js'

const sampleStores = [quarrel, selvedge] as const

async function findOrCreateStore(slug: string) {
  try {
    return await Store.findBy({ slug })
  } catch (error) {
    if (!(error instanceof RecordNotFound)) throw error
  }

  try {
    return await Store.create({ slug })
  } catch (error) {
    if (!(error instanceof RecordInvalid)) throw error

    // Another run created the store. One that is not ready yet needs a retry.
    return await Store.findBy({ slug }).catch(() => {
      throw error
    })
  }
}

async function isSampleOwned(objectId: string): Promise<boolean> {
  const owner = await Membership.where({ objectId, role: 'owner' })
    .include('user')
    .first()

  return owner === null || owner.user.email === SAMPLE_OWNER_EMAIL
}

async function sampleUser(email: string): Promise<User> {
  const existing = await User.where({ email }).first()
  if (existing) return existing

  const password = crypto.randomUUID()
  const user = await User.create({ email, password })
  console.log(`First sign-in password for ${email}: ${password}`)

  return user
}

export class SampleStoresJob extends ApplicationJob.args({
  reset: z.boolean().default(false),
}) {
  async perform(): Promise<void> {
    for (const { slug, ...seed } of sampleStores) {
      const store = await findOrCreateStore(slug)
      if (!(await isSampleOwned(store.id))) continue

      await store.seed(seed, { reset: this.args.reset })
    }
  }

  /**
   * Creates the sample accounts and memberships using D1 only, so
   * `piston db seed production` works without calling Durable Objects.
   */
  static async seedAccounts(): Promise<void> {
    const ids = await Promise.all(
      SAMPLE_STORE_SLUGS.map(async (slug) => {
        const record = await RegisteredObject.where({
          objectClass: Store.name,
          state: 'ready',
          lookup: JSON.stringify({ slug }),
        }).first()
        if (record) return record.uuid

        throw new Error(
          `The sample store ${slug} is not ready yet. Wait for the hourly SampleStoresJob to create it, then run this command again.`,
        )
      }),
    )

    const owner = await sampleUser(SAMPLE_OWNER_EMAIL)
    const staff = await sampleUser(SAMPLE_STAFF_EMAIL)

    for (const [index, objectId] of ids.entries()) {
      const slug = SAMPLE_STORE_SLUGS[index]
      const membership = await Membership.where({
        objectId,
        role: 'owner',
      }).first()
      if (membership && membership.userId !== owner.id) {
        throw new Error(`Another account owns the sample store ${slug}.`)
      }

      if (!membership) {
        await Membership.create({ objectId, userId: owner.id, role: 'owner' })
      }
      if (
        slug === quarrel.slug &&
        !(await Membership.where({ objectId, userId: staff.id }).first())
      ) {
        await Membership.create({ objectId, userId: staff.id, role: 'staff' })
      }
    }
  }
}
