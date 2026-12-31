import { env } from 'cloudflare:workers'
import { Order } from '../app/models/order.js'

export async function placeOrder({
  storeId,
  cartId,
  totalPrice,
  customerName,
  customerEmail,
  shippingAddress,
}: {
  storeId: number
  cartId: number
  totalPrice: number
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
        WHERE carts.id = ? AND stores.id = ?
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
  const database = env.DB
  const now = Date.now()

  const returnStock = database
    .prepare(
      `
        UPDATE products
        SET stock = products.stock + returned.quantity, updated_at = ?
        FROM (
          SELECT product_id, SUM(quantity) AS quantity
          FROM order_items WHERE order_id = ?
          GROUP BY product_id
        ) AS returned
        WHERE products.id = returned.product_id AND products.store_id = ?
          AND EXISTS (SELECT 1 FROM orders WHERE id = ? AND status != 'cancelled')
      `,
    )
    .bind(now, order.id, order.storeId, order.id)

  const markCancelled = database
    .prepare(
      `
        UPDATE orders SET status = 'cancelled', updated_at = ?
        WHERE id = ? AND status != 'cancelled'
      `,
    )
    .bind(now, order.id)

  await database.batch([returnStock, markCancelled])
}
