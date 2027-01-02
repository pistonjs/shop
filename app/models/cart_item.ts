import { cartQuantityLimit, MAX_CART_QUANTITY } from '../../lib/validation.js'

export class CartItem extends ApplicationModel.fields({
  cart: belongsTo(() => Cart).required(),
  product: belongsTo(() => Product).required(),
  quantity: integer().required().min(1).max(MAX_CART_QUANTITY),
}) {
  static checkQuantity(product: Product, quantity: number): void {
    if (quantity > MAX_CART_QUANTITY) {
      throw new InvalidInput({ quantity: [cartQuantityLimit] })
    }

    if (product.status !== 'active') {
      throw new InvalidInput({
        quantity: [`${product.name} is no longer available.`],
      })
    }

    if (quantity > product.stock) {
      const message =
        product.stock === 0
          ? `${product.name} is out of stock.`
          : `Only ${product.stock} in stock for ${product.name}.`
      throw new InvalidInput({ quantity: [message] })
    }
  }
}
