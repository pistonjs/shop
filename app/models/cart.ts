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
const ABANDONED_CART_TTL_MS = 30 * 24 * 60 * 60 * 1000
const ABANDONED_CART_BATCH_LIMIT = 20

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

    return cart.load()
  }

  static async add(
    productId: number,
    quantity: number,
    token: string | undefined,
  ): Promise<Cart> {
    return Store.current().transaction(async () => {
      const product = await Product.active().find(productId)
      const cart = await this.findOpenByToken(token)
      const item = cart
        ? await CartItem.where({ cartId: cart.id, productId }).first()
        : null

      const nextQuantity = (item?.quantity ?? 0) + quantity
      CartItem.checkQuantity(product, nextQuantity)

      if (!cart) await this.pruneAbandoned()

      const openCart =
        cart ?? (await Cart.create({ token: crypto.randomUUID() }))
      if (item) {
        await item.update({ quantity: nextQuantity })
      } else {
        await CartItem.create({
          cartId: openCart.id,
          productId,
          quantity: nextQuantity,
        })
      }

      return openCart
    })
  }

  static async updateItem(
    id: string,
    quantity: number,
    token: string | undefined,
  ): Promise<void> {
    await Store.current().transaction(async () => {
      const item = await this.findOpenItem(id, token)
      const product = await Product.find(item.productId)
      CartItem.checkQuantity(product, quantity)
      await item.update({ quantity })
    })
  }

  static async removeItem(
    id: string,
    token: string | undefined,
  ): Promise<void> {
    await Store.current().transaction(async () => {
      const item = await this.findOpenItem(id, token)
      await item.destroy()
    })
  }

  // A write to an item does not update its cart, so both dates count.
  private static async pruneAbandoned(): Promise<void> {
    const cutoff = new Date(Date.now() - ABANDONED_CART_TTL_MS)
    const staleCarts = await this.where({ updatedAt: { lt: cutoff } })
      .where(
        sql`NOT EXISTS (SELECT 1 FROM orders WHERE orders.cart_id = ${Cart.table.id})
          AND NOT EXISTS (
            SELECT 1 FROM cart_items
            WHERE cart_items.cart_id = ${Cart.table.id}
              AND cart_items.updated_at >= ${cutoff.getTime()}
          )`,
      )
      .order('updatedAt', 'asc')
      .order('id', 'asc')
      .limit(ABANDONED_CART_BATCH_LIMIT)

    for (const stale of staleCarts) {
      await stale.destroy()
    }
  }

  private static async findOpenItem(
    id: string,
    token: string | undefined,
  ): Promise<CartItem> {
    const cart = await this.findOpenByToken(token)
    if (!cart) throw new RecordNotFound('CartItem', id)

    return CartItem.where({ cartId: cart.id }).find(id)
  }

  async load(): Promise<LoadedCart> {
    const cartItems = await CartItem.where({ cartId: this.id })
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
