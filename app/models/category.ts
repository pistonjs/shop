import { slugSchema } from '../../lib/validation.js'

export class Category extends ApplicationModel.fields({
  name: string().required().max(60),
  slug: string().required().unique().max(60).check(slugSchema),
}) {
  products = hasMany(() => Product)

  async deleteKeepingProducts(): Promise<void> {
    await Store.current().transaction(async () => {
      for (const product of await this.products) {
        await product.update({ categoryId: null })
      }
      await this.destroy()
    })
  }
}
