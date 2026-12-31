import { type Query } from '@pistonjs/database'
import { type Context } from 'hono'
import { sql } from 'drizzle-orm'
import { Cart } from '../app/models/cart.js'
import { CartItem } from '../app/models/cart_item.js'
import { type Product } from '../app/models/product.js'
import { type Store } from '../app/models/store.js'
import { readCartToken, writeCartToken } from './cart_cookie.js'

export interface LoadedCart {
  readonly items: readonly {
    readonly item: CartItem
    readonly product: Product
    readonly lineTotal: number
  }[]
  readonly itemCount: number
  readonly subtotal: number
}

function cartForCookie(c: Context, storeId: number): Query<Cart> | null {
  const token = readCartToken(c, storeId)

  return token ? Cart.where({ storeId, token }) : null
}

export async function findStoreCart(
  c: Context,
  storeId: number,
): Promise<Cart | null> {
  return cartForCookie(c, storeId)?.first() ?? null
}

export async function findOpenStoreCart(
  c: Context,
  storeId: number,
): Promise<Cart | null> {
  return (
    cartForCookie(c, storeId)
      ?.where(
        sql`NOT EXISTS (SELECT 1 FROM orders WHERE orders.cart_id = ${Cart.table.id})`,
      )
      .first() ?? null
  )
}

export async function loadStoreCart(
  c: Context,
  store: Store,
): Promise<LoadedCart> {
  const cart = await findOpenStoreCart(c, store.id)
  if (!cart) return { items: [], itemCount: 0, subtotal: 0 }

  const rawItems = await CartItem.where({ cartId: cart.id })
    .order('id', 'asc')
    .include('product')

  const items = rawItems
    .filter((entry) => entry.product.storeId === store.id)
    .map((entry) => ({
      item: entry,
      product: entry.product,
      lineTotal: entry.product.price * entry.quantity,
    }))

  const itemCount = items.reduce((sum, entry) => sum + entry.item.quantity, 0)
  const subtotal = items.reduce((sum, entry) => sum + entry.lineTotal, 0)

  return { items, itemCount, subtotal }
}

export async function findOrCreateStoreCart(
  c: Context,
  store: Store,
): Promise<Cart> {
  const existing = await findOpenStoreCart(c, store.id)
  if (existing) return existing

  const token = crypto.randomUUID()
  const cart = await Cart.create({ storeId: store.id, token })
  writeCartToken(c, store.id, token)

  return cart
}
