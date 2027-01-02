import * as z from 'zod'
import { quarrel } from '../../db/sample_stores/quarrel.js'
import { selvedge } from '../../db/sample_stores/selvedge.js'
import {
  SAMPLE_OWNER_EMAIL,
  SAMPLE_STAFF_EMAIL,
  SAMPLE_STORE_SLUGS,
} from '../../lib/sample_stores.js'

const sampleStores = [quarrel, selvedge] as const
const storeLookupSchema = z.object({ slug: z.string() })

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
    return await Store.findBy({ slug })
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
    const lookups = SAMPLE_STORE_SLUGS.map((slug) => JSON.stringify({ slug }))
    const records = await RegisteredObject.where({
      objectClass: Store.name,
      state: 'ready',
      lookup: lookups,
    })

    const storeIds = new Map<string, string>()
    for (const { uuid, lookup } of records) {
      const parsed = storeLookupSchema.safeParse(JSON.parse(lookup))
      if (parsed.success) storeIds.set(parsed.data.slug, uuid)
    }

    const missing = SAMPLE_STORE_SLUGS.filter((slug) => !storeIds.has(slug))
    if (missing.length > 0) {
      throw new Error(
        `Sample stores are not ready yet (${missing.join(', ')}). Wait for the hourly SampleStoresJob to create them, then run this command again.`,
      )
    }

    const owner = await sampleUser(SAMPLE_OWNER_EMAIL)
    const staff = await sampleUser(SAMPLE_STAFF_EMAIL)

    for (const slug of SAMPLE_STORE_SLUGS) {
      const objectId = storeIds.get(slug)
      if (objectId === undefined) continue

      const membership = await Membership.where({
        objectId,
        role: 'owner',
      }).first()
      if (membership && membership.userId !== owner.id) continue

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
