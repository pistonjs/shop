import { currencySchema, hexColorSchema } from '../../lib/validation.js'

export class StoreProfile extends ApplicationModel.fields({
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
}
