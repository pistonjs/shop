import { quarrel } from './sample_stores/quarrel.js'
import { selvedge } from './sample_stores/selvedge.js'

async function sampleUser(email: string): Promise<User> {
  const existing = await User.where({ email }).first()
  if (existing) return existing

  const password = crypto.randomUUID()
  const user = await User.create({ email, password })
  console.log(`First sign-in password for ${email}: ${password}`)

  return user
}

const owner = await sampleUser('owner@example.com')
const staff = await sampleUser('staff@example.com')

for (const { slug, ...seed } of [quarrel, selvedge]) {
  const store = await Store.findBy({ slug }).catch((error: unknown) => {
    if (!(error instanceof RecordNotFound)) throw error
    return Store.create({ slug })
  })

  const objectId = store.id
  const membership = await Membership.where({ objectId, role: 'owner' }).first()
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

  await store.seed(seed)
}
