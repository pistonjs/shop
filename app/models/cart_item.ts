import { MAX_CART_QUANTITY } from '../../lib/validation.js'

export class CartItem extends ApplicationModel.fields({
  cart: belongsTo(() => Cart).required(),
  product: belongsTo(() => Product).required(),
  quantity: integer().required().min(1).max(MAX_CART_QUANTITY),
}) {}
