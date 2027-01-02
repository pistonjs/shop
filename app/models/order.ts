import { sql } from 'drizzle-orm'
import * as z from 'zod'
import {
  currencySchema,
  type OrderStatus,
  orderStatusSchema,
} from '../../lib/validation.js'

type Checkout = Pick<
  Order,
  | 'customerName'
  | 'customerEmail'
  | 'shippingAddress'
  | 'totalPrice'
  | 'currency'
>

export class Order extends ApplicationModel.fields({
  cart: belongsTo(() => Cart)
    .required()
    .unique(),
  token: string().required().unique().hidden(),
  orderNumber: string().required().unique().max(32),
  status: string().required().check(orderStatusSchema).default('new'),
  customerName: string().required().max(120),
  customerEmail: string().required().max(160).check(z.email().toLowerCase()),
  shippingAddress: text().required().max(500),
  currency: string().required().check(currencySchema),
  totalPrice: integer().required().min(0),
}) {
  items = hasMany(() => OrderItem, { onDelete: 'delete' })

  static async place(
    cartToken: string | undefined,
    slug: string,
    checkout: Checkout,
  ): Promise<Order> {
    return Store.current().transaction(async () => {
      const cart = await Cart.findByToken(cartToken)
      const existing = cart && (await this.where({ cartId: cart.id }).first())
      if (existing) return existing

      const contents = await cart?.load()
      if (!cart || !contents?.items.length) {
        throw new InvalidInput({
          base: ['Your cart is empty. Add an item before placing an order.'],
        })
      }

      const { currency } = await StoreProfile.current()
      if (
        contents.subtotal !== checkout.totalPrice ||
        currency !== checkout.currency
      ) {
        throw new InvalidInput({
          base: [
            'The price changed. Review the updated total before placing your order.',
          ],
        })
      }

      for (const { item, product } of contents.items) {
        if (product.status !== 'active') {
          throw new InvalidInput({
            base: [`${product.name} is no longer available.`],
          })
        }
        if (product.stock === 0) {
          throw new InvalidInput({ base: [`${product.name} is out of stock.`] })
        }
        if (product.stock < item.quantity) {
          throw new InvalidInput({
            base: [`${product.name} has only ${product.stock} left in stock.`],
          })
        }
      }

      const order = await this.create({
        ...checkout,
        cartId: cart.id,
        token: crypto.randomUUID(),
        orderNumber: await this.nextOrderNumber(slug),
      })

      for (const { item, product } of contents.items) {
        await OrderItem.create({
          ...OrderItem.snapshot(product, item.quantity),
          orderId: order.id,
        })
        await product.update({ stock: product.stock - item.quantity })
      }

      return order
    })
  }

  async changeStatus(status: OrderStatus): Promise<boolean> {
    return Store.current().transaction(async () => {
      await this.reload()
      if (this.status === 'cancelled') return status === 'cancelled'

      if (status === 'cancelled') {
        const items = await OrderItem.where({ orderId: this.id }).include(
          'product',
        )
        for (const { product, quantity } of items) {
          if (product) await product.update({ stock: product.stock + quantity })
        }
      }

      await this.update({ status })
      return true
    })
  }

  private static async nextOrderNumber(slug: string): Promise<string> {
    // The slug prefix can change. Read the number after the three letters and hyphen.
    const last = await this.where(
      sql`
      ${Order.table.id} = (
        SELECT id FROM orders
        ORDER BY CAST(SUBSTR(order_number, 5) AS INTEGER) DESC LIMIT 1
      )
    `,
    ).first()
    const previousNumber = last
      ? Number.parseInt(last.orderNumber.slice(4), 10) || 0
      : 1000
    const prefix = `${slug.replaceAll('-', '')}xxx`.slice(0, 3).toUpperCase()

    return `${prefix}-${previousNumber + 1}`
  }
}
