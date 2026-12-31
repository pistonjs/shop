import { db } from '@pistonjs/database'
import { and, eq, sql } from 'drizzle-orm'
import { type BatchItem } from 'drizzle-orm/batch'
import { type Cart } from '../app/models/cart.js'
import { CartItem } from '../app/models/cart_item.js'
import { Order } from '../app/models/order.js'
import { OrderItem } from '../app/models/order_item.js'
import { Product } from '../app/models/product.js'
import { type Store } from '../app/models/store.js'
import { type LoadedCartItem } from './cart_store.js'
import { generateToken } from './validation.js'

export type PlaceOrderResult =
  | { readonly ok: true; readonly order: Order }
  | { readonly ok: false; readonly message: string }

function makeOrderNumber(storeSlug: string): string {
  const prefix = storeSlug
    .replace(/[^a-z0-9]/gi, '')
    .slice(0, 3)
    .toUpperCase()
    .padEnd(3, 'X')

  const bytes = new Uint8Array(3)
  crypto.getRandomValues(bytes)
  const code = ((bytes[0]! << 16) | (bytes[1]! << 8) | bytes[2]!)
    .toString(36)
    .toUpperCase()
    .slice(0, 5)
    .padStart(5, '0')

  return `${prefix}-${code}`
}

async function describeStockFailure(
  storeId: number,
  items: readonly LoadedCartItem[],
): Promise<string> {
  const productIds = items.map((entry) => entry.product.id)
  const current = await Product.where({
    storeId,
    id: productIds,
  })
  const byId = new Map(current.map((product) => [product.id, product]))

  for (const entry of items) {
    const fresh = byId.get(entry.product.id)

    if (!fresh || fresh.status !== 'active') {
      return `${entry.product.name} is no longer available.`
    }

    if (fresh.stock === 0) {
      return `${fresh.name} is out of stock.`
    }

    if (fresh.stock < entry.item.quantity) {
      return `${fresh.name} has only ${fresh.stock} left in stock.`
    }
  }

  return 'Some items in your cart no longer have enough stock.'
}

export async function placeOrder({
  store,
  cart,
  items,
  customerName,
  customerEmail,
  shippingAddress,
}: {
  store: Store
  cart: Cart
  items: readonly LoadedCartItem[]
  customerName: string
  customerEmail: string
  shippingAddress: string
}): Promise<PlaceOrderResult> {
  if (items.length === 0) {
    return { ok: false, message: 'Your cart is empty.' }
  }

  const ordered = [...items].sort((a, b) => a.product.id - b.product.id)

  for (const entry of ordered) {
    if (entry.product.status !== 'active') {
      return {
        ok: false,
        message: `${entry.product.name} is no longer available.`,
      }
    }

    if (entry.product.stock === 0) {
      return { ok: false, message: `${entry.product.name} is out of stock.` }
    }

    if (entry.product.stock < entry.item.quantity) {
      return {
        ok: false,
        message: `${entry.product.name} has only ${entry.product.stock} left in stock.`,
      }
    }
  }

  const now = new Date()
  const token = generateToken(24)
  const orderNumber = makeOrderNumber(store.slug)
  const totalPrice = ordered.reduce((sum, entry) => sum + entry.lineTotal, 0)

  const stockUpdates = ordered.map((entry) =>
    db()
      .update(Product.table)
      .set({
        stock: sql`CASE WHEN ${Product.table.status} = 'active' THEN ${Product.table.stock} - ${entry.item.quantity} ELSE -1 END`,
        updatedAt: now,
      })
      .where(
        and(
          eq(Product.table.id, entry.product.id),
          eq(Product.table.storeId, store.id),
        ),
      ),
  )

  const insertOrder = db().insert(Order.table).values({
    storeId: store.id,
    token,
    orderNumber,
    status: 'new',
    customerName,
    customerEmail,
    shippingAddress,
    currency: store.currency,
    totalPrice,
    createdAt: now,
    updatedAt: now,
  })

  const insertItems = ordered.map((entry) =>
    db()
      .insert(OrderItem.table)
      .values({
        orderId: sql`(SELECT id FROM orders WHERE token = ${token})`,
        productId: entry.product.id,
        productName: entry.product.name,
        unitPrice: entry.product.price,
        quantity: entry.item.quantity,
        lineTotal: entry.lineTotal,
        createdAt: now,
        updatedAt: now,
      }),
  )

  const clearCart = db()
    .delete(CartItem.table)
    .where(eq(CartItem.table.cartId, cart.id))

  const [firstStockUpdate, ...otherStockUpdates] = stockUpdates

  if (!firstStockUpdate) {
    return { ok: false, message: 'Your cart is empty.' }
  }

  const statements: [BatchItem<'sqlite'>, ...BatchItem<'sqlite'>[]] = [
    firstStockUpdate,
    ...otherStockUpdates,
    insertOrder,
    ...insertItems,
    clearCart,
  ]

  try {
    await db().batch(statements)
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('Insufficient stock')
    ) {
      const message = await describeStockFailure(store.id, ordered)

      return { ok: false, message }
    }

    throw error
  }

  const created = await Order.where({ storeId: store.id, token }).first()

  if (!created) {
    throw new Error('Order was not found after batch commit.')
  }

  return { ok: true, order: created }
}

export async function cancelOrderAndReturnStock(order: Order): Promise<void> {
  if (order.status === 'cancelled') return

  const items = await OrderItem.where({ orderId: order.id }).order('id', 'asc')
  const now = new Date()

  const restockStatements = items
    .filter((item) => item.productId !== null)
    .map((item) =>
      db()
        .update(Product.table)
        .set({
          stock: sql`${Product.table.stock} + ${item.quantity}`,
          updatedAt: now,
        })
        .where(
          and(
            eq(Product.table.id, item.productId!),
            eq(Product.table.storeId, order.storeId),
            sql`EXISTS (SELECT 1 FROM orders WHERE id = ${order.id} AND status != 'cancelled')`,
          ),
        ),
    )

  const markCancelled = db()
    .update(Order.table)
    .set({ status: 'cancelled', updatedAt: now })
    .where(
      and(
        eq(Order.table.id, order.id),
        sql`${Order.table.status} != 'cancelled'`,
      ),
    )

  const [firstRestock, ...otherRestocks] = restockStatements
  const statements: [BatchItem<'sqlite'>, ...BatchItem<'sqlite'>[]] =
    firstRestock
      ? [firstRestock, ...otherRestocks, markCancelled]
      : [markCancelled]

  await db().batch(statements)
}
