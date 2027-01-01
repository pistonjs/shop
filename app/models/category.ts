import { slugSchema } from '../../lib/validation.js'

export class Category extends ApplicationModel.fields({
  name: string().required().max(60),
  slug: string().required().unique().max(60).check(slugSchema),
}) {
  products = hasMany(() => Product)
}
