import { db } from '@pistonjs/database'
import { env } from 'cloudflare:workers'
import { and, eq, exists, ne, sql } from 'drizzle-orm'
import { Order } from '../app/models/order.js'
import { OrderItem } from '../app/models/order_item.js'
import { Product } from '../app/models/product.js'
import { type Currency } from './validation.js'

export async function placeOrder({
  storeId,
  cartId,
  totalPrice,
  currency,
  customerName,
  customerEmail,
  shippingAddress,
}: {
  storeId: number
  cartId: number
  totalPrice: number
  currency: Currency
  customerName: string
  customerEmail: string
  shippingAddress: string
}): Promise<Order | null> {
  const database = env.DB
  const token = crypto.randomUUID()
  const now = Date.now()

  const insertOrder = database
    .prepare(
      `
        INSERT INTO orders (
          store_id, cart_id, token, order_number, customer_name, customer_email,
          shipping_address, currency, total_price, created_at, updated_at
        )
        SELECT stores.id, carts.id, ?,
          UPPER(SUBSTR(REPLACE(stores.slug, '-', '') || 'xxx', 1, 3)) || '-' ||
            (SELECT COALESCE(MAX(CAST(SUBSTR(order_number, 5) AS INTEGER)), 1000) + 1
             FROM orders WHERE store_id = stores.id),
          ?, ?, ?, stores.currency,
          SUM(products.price * cart_items.quantity), ?, ?
        FROM carts
        JOIN stores ON stores.id = carts.store_id
        JOIN cart_items ON cart_items.cart_id = carts.id
        JOIN products ON products.id = cart_items.product_id AND products.store_id = stores.id
        WHERE carts.id = ? AND stores.id = ? AND stores.currency = ?
        GROUP BY carts.id
        HAVING SUM(products.price * cart_items.quantity) = ?
        ON CONFLICT(cart_id) DO NOTHING
      `,
    )
    .bind(
      token,
      customerName,
      customerEmail,
      shippingAddress,
      now,
      now,
      cartId,
      storeId,
      currency,
      totalPrice,
    )

  // Only the order inserted by this submission receives items and changes stock.
  const insertItems = database
    .prepare(
      `
        INSERT INTO order_items (
          order_id, product_id, product_name, unit_price, quantity, line_total,
          created_at, updated_at
        )
        SELECT orders.id, products.id, products.name, products.price, cart_items.quantity,
          products.price * cart_items.quantity, ?, ?
        FROM orders
        JOIN cart_items ON cart_items.cart_id = orders.cart_id
        JOIN products ON products.id = cart_items.product_id AND products.store_id = orders.store_id
        WHERE orders.token = ?
        ORDER BY cart_items.id
      `,
    )
    .bind(now, now, token)

  const lowerStock = database
    .prepare(
      `
        UPDATE products
        SET stock = CASE WHEN products.status = 'active'
          THEN products.stock - order_items.quantity ELSE -1 END,
          updated_at = ?
        FROM order_items JOIN orders ON orders.id = order_items.order_id
        WHERE orders.token = ? AND products.id = order_items.product_id
      `,
    )
    .bind(now, token)

  try {
    await database.batch([insertOrder, insertItems, lowerStock])
  } catch (error) {
    // The stock trigger aborts the whole batch.
    if (!(
      error instanceof Error && error.message.includes('Insufficient stock')
    )) {
      throw error
    }
  }

  return Order.where({ storeId, cartId }).first()
}

export async function cancelOrderAndReturnStock(order: Order): Promise<void> {
  const database = db()
  const products = Product.table
  const orders = Order.table
  const items = OrderItem.table

  const returned = database
    .select({
      productId: items.productId,
      quantity: sql<number>`sum(${items.quantity})`.as('quantity'),
    })
    .from(items)
    .where(eq(items.orderId, order.id))
    .groupBy(items.productId)
    .as('returned')

  const openOrder = and(eq(orders.id, order.id), ne(orders.status, 'cancelled'))
  const returnStock = database
    .update(products)
    .set({ stock: sql`${products.stock} + ${returned.quantity}` })
    .from(returned)
    .where(
      and(
        eq(products.id, returned.productId),
        eq(products.storeId, order.storeId),
        exists(
          database.select({ id: orders.id }).from(orders).where(openOrder),
        ),
      ),
    )

  const markCancelled = database
    .update(orders)
    .set({ status: 'cancelled' })
    .where(openOrder)

  await database.batch([returnStock, markCancelled])
}
