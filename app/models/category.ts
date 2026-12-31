import { slugSchema } from '../../lib/validation.js'

export class Category extends ApplicationModel.fields({
  store: belongsTo(() => Store).required(),
  name: string().required().max(60),
  slug: string().required().max(60).check(slugSchema),
}) {
  products = hasMany(() => Product)
}
