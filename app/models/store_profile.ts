import {
  type Currency,
  currencySchema,
  hexColorSchema,
} from '../../lib/validation.js'

export interface StoreView {
  readonly objectId: string
  readonly slug: string
  readonly name: string
  readonly tagline: string
  readonly currency: Currency
  readonly accentColor: string
}

export class StoreProfile extends ApplicationModel.fields({
  objectId: string().required().unique(),
  name: string().required().max(80),
  tagline: string().required().max(160),
  currency: string().required().check(currencySchema),
  accentColor: string().required().check(hexColorSchema),
}) {
  static async current(): Promise<StoreProfile> {
    const profile = await this.first()

    if (!profile) throw new RecordNotFound('StoreProfile', 'current')

    return profile
  }

  static async forSlug(slug: string): Promise<StoreView> {
    return (await this.current()).withSlug(slug)
  }

  static async enqueueListing(): Promise<void> {
    const profile = await this.first()

    if (profile) await PublishListingJob.forStore(profile.objectId)
  }

  withSlug(slug: string): StoreView {
    return {
      objectId: this.objectId,
      slug,
      name: this.name,
      tagline: this.tagline,
      currency: this.currency,
      accentColor: this.accentColor,
    }
  }

  override async save(): Promise<void> {
    await super.save()
    await PublishListingJob.forStore(this.objectId)
  }
}
