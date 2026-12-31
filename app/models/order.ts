import * as z from 'zod'
import { currencySchema, orderStatusSchema } from '../../lib/validation.js'

export class Order extends ApplicationModel.fields({
  store: belongsTo(() => Store).required(),
  cart: belongsTo(() => Cart)
    .required()
    .unique(),
  token: string().required().unique().hidden(),
  orderNumber: string().required().max(32),
  status: string().required().check(orderStatusSchema).default('new'),
  customerName: string().required().max(120),
  customerEmail: string().required().max(160).check(z.email().toLowerCase()),
  shippingAddress: text().required().max(500),
  currency: string().required().check(currencySchema),
  totalPrice: integer().required().min(0),
}) {
  items = hasMany(() => OrderItem, { onDelete: 'delete' })
}
