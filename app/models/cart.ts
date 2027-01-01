import { sql } from 'drizzle-orm'

export interface LoadedCart {
  readonly items: readonly {
    readonly item: CartItem
    readonly product: Product
    readonly lineTotal: number
  }[]
  readonly itemCount: number
  readonly subtotal: number
}

const EMPTY_CART: LoadedCart = { items: [], itemCount: 0, subtotal: 0 }

export class Cart extends ApplicationModel.fields({
  token: string().required().unique().hidden(),
}) {
  items = hasMany(() => CartItem, { onDelete: 'delete' })

  static findByToken(token: string | undefined): Promise<Cart | null> {
    return token ? this.where({ token }).first() : Promise.resolve(null)
  }

  static findOpenByToken(token: string | undefined): Promise<Cart | null> {
    if (!token) return Promise.resolve(null)

    return this.where({ token })
      .where(
        sql`NOT EXISTS (SELECT 1 FROM orders WHERE orders.cart_id = ${Cart.table.id})`,
      )
      .first()
  }

  static async loadOpen(token: string | undefined): Promise<LoadedCart> {
    const cart = await this.findOpenByToken(token)
    if (!cart) return EMPTY_CART

    const cartItems = await CartItem.where({ cartId: cart.id })
      .order('id', 'asc')
      .include('product')

    const items = cartItems.map((item) => ({
      item,
      product: item.product,
      lineTotal: item.product.price * item.quantity,
    }))

    const itemCount = items.reduce((sum, entry) => sum + entry.item.quantity, 0)
    const subtotal = items.reduce((sum, entry) => sum + entry.lineTotal, 0)

    return { items, itemCount, subtotal }
  }
}
