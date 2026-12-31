import { type Context } from 'hono'
import { Cart } from '../app/models/cart.js'
import { CartItem } from '../app/models/cart_item.js'
import { type Product } from '../app/models/product.js'
import { type Store } from '../app/models/store.js'
import { readCartToken, writeCartToken } from './cart_cookie.js'
import { generateToken } from './validation.js'

export interface LoadedCartItem {
  readonly item: CartItem
  readonly product: Product
  readonly lineTotal: number
}

export interface LoadedCart {
  readonly cart: Cart | null
  readonly items: readonly LoadedCartItem[]
  readonly itemCount: number
  readonly subtotal: number
}

export async function loadStoreCart(
  c: Context,
  store: Store,
): Promise<LoadedCart> {
  const token = readCartToken(c, store.id)

  if (!token) {
    return { cart: null, items: [], itemCount: 0, subtotal: 0 }
  }

  const cart = await Cart.where({ storeId: store.id, token }).first()

  if (!cart) {
    return { cart: null, items: [], itemCount: 0, subtotal: 0 }
  }

  const rawItems = await CartItem.where({ cartId: cart.id })
    .order('id', 'asc')
    .include('product')

  const items: LoadedCartItem[] = rawItems
    .filter((entry) => entry.product.storeId === store.id)
    .map((entry) => ({
      item: entry,
      product: entry.product,
      lineTotal: entry.product.price * entry.quantity,
    }))

  const itemCount = items.reduce((sum, entry) => sum + entry.item.quantity, 0)
  const subtotal = items.reduce((sum, entry) => sum + entry.lineTotal, 0)

  return { cart, items, itemCount, subtotal }
}

export async function findOrCreateStoreCart(
  c: Context,
  store: Store,
): Promise<Cart> {
  const existingToken = readCartToken(c, store.id)

  if (existingToken) {
    const existing = await Cart.where({
      storeId: store.id,
      token: existingToken,
    }).first()

    if (existing) return existing
  }

  const token = generateToken(24)
  const cart = await Cart.create({ storeId: store.id, token })
  writeCartToken(c, store.id, token)

  return cart
}
