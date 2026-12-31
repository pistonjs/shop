export class CartItem extends ApplicationModel.fields({
  cart: belongsTo(() => Cart).required(),
  product: belongsTo(() => Product).required(),
  quantity: integer().required().min(1).max(99),
}) {}
