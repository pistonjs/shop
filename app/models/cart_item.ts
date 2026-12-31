import { sql } from 'drizzle-orm'
import { MAX_CART_QUANTITY } from '../../lib/validation.js'

export class CartItem extends ApplicationModel.fields({
  cart: belongsTo(() => Cart).required(),
  product: belongsTo(() => Product).required(),
  quantity: integer().required().min(1).max(MAX_CART_QUANTITY),
}) {
  static async addQuantity(
    cartId: number,
    productId: number,
    quantity: number,
  ): Promise<void> {
    const { table } = this

    await db()
      .insert(table)
      .values({ cartId, productId, quantity })
      .onConflictDoUpdate({
        target: [table.cartId, table.productId],
        set: {
          quantity: sql`min(${table.quantity} + excluded.quantity, ${MAX_CART_QUANTITY})`,
        },
      })
  }
}
