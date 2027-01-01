import { type Currency } from '../../lib/validation.js'

let storeCounter = 0

export interface TestStore {
  readonly id: string
  readonly slug: string
  readonly name: string
  readonly tagline: string
  readonly currency: Currency
  readonly accentColor: string
}

export async function createStore(
  overrides: Partial<Omit<TestStore, 'id'>> = {},
): Promise<TestStore> {
  storeCounter += 1
  const slug = overrides.slug ?? `store-${storeCounter}`
  const name = overrides.name ?? `Store ${storeCounter}`
  const tagline = overrides.tagline ?? `Goods from store ${storeCounter}.`
  const currency = overrides.currency ?? 'USD'
  const accentColor = overrides.accentColor ?? '#1d4e4f'

  const handle = await Store.create({ slug })
  const profile = await runInObject(Store, handle.id, async () => {
    const profile = await StoreProfile.create({
      name,
      tagline,
      currency,
      accentColor,
    })
    return profile.toJSON()
  })

  return {
    id: handle.id,
    slug,
    name: profile.name,
    tagline: profile.tagline,
    currency: profile.currency,
    accentColor: profile.accentColor,
  }
}
