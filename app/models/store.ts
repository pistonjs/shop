import {
  currencySchema,
  hexColorSchema,
  slugSchema,
} from '../../lib/validation.js'

export class Store extends ApplicationModel.fields({
  name: string().required().max(80),
  slug: string().required().unique().max(60).check(slugSchema),
  tagline: string().required().max(160),
  currency: string().required().check(currencySchema),
  accentColor: string().required().check(hexColorSchema),
}) {
  categories = hasMany(() => Category, { onDelete: 'delete' })
  products = hasMany(() => Product, { onDelete: 'delete' })
  carts = hasMany(() => Cart, { onDelete: 'delete' })
  orders = hasMany(() => Order, { onDelete: 'delete' })

  static async findBySlug(slug: string): Promise<Store> {
    const store = await this.where({ slug }).first()

    if (!store) throw new RecordNotFound('Store', slug)

    return store
  }
}
