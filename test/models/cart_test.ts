import { expect, test } from 'vitest'
import { createStore } from '../support/store_helper.js'

const DAY_MS = 24 * 60 * 60 * 1000

test('creates a cart and hides its token from JSON serialization', async () => {
  const store = await createStore()

  await runInObject(Store, store.id, async () => {
    const cart = await CartFactory.create()

    expect(cart.token.length).toBeGreaterThanOrEqual(32)
    const serialized = JSON.parse(JSON.stringify(cart)) as Record<
      string,
      unknown
    >
    expect(serialized.token).toBeUndefined()
  })
})

test('creating a new cart prunes at most 20 abandoned carts while keeping ordered and active ones', async () => {
  const store = await createStore()

  await runInObject(Store, store.id, async (object) => {
    const product = await ProductFactory.create({ stock: 99, status: 'active' })
    const oldTime = Date.now() - 35 * DAY_MS
    const recentTime = Date.now() - 5 * DAY_MS

    // Create 25 stale abandoned carts with items.
    for (let i = 0; i < 25; i++) {
      const stale = await CartFactory.create()
      const item = await CartItemFactory.create({
        cartId: stale.id,
        productId: product.id,
      })
      object.ctx.storage.sql.exec(
        'UPDATE carts SET updated_at = ? WHERE id = ?',
        oldTime + i,
        stale.id,
      )
      object.ctx.storage.sql.exec(
        'UPDATE cart_items SET updated_at = ? WHERE id = ?',
        oldTime + i,
        item.id,
      )
    }

    // Stale cart that has an order must be kept.
    const orderedCart = await CartFactory.create()
    await OrderFactory.create({ cartId: orderedCart.id })
    object.ctx.storage.sql.exec(
      'UPDATE carts SET updated_at = ? WHERE id = ?',
      oldTime,
      orderedCart.id,
    )

    // Cart whose row is old, but whose item was updated recently, must be kept.
    const recentItemCart = await CartFactory.create()
    const recentItem = await CartItemFactory.create({
      cartId: recentItemCart.id,
      productId: product.id,
    })
    object.ctx.storage.sql.exec(
      'UPDATE carts SET updated_at = ? WHERE id = ?',
      oldTime,
      recentItemCart.id,
    )
    object.ctx.storage.sql.exec(
      'UPDATE cart_items SET updated_at = ? WHERE id = ?',
      recentTime,
      recentItem.id,
    )

    // Adding to an existing cart does not prune abandoned carts.
    const existingCart = await CartFactory.create()
    await Cart.add(product.id, 1, existingCart.token)
    expect(await Cart.count()).toBe(28)

    // Creating a new cart prunes at most 20 abandoned carts in the same transaction.
    const created = await Cart.add(product.id, 1, undefined)
    expect(await Cart.count()).toBe(9)
    expect(await Cart.where({ id: created.id }).first()).not.toBeNull()
    expect(await Cart.where({ id: orderedCart.id }).first()).not.toBeNull()
    expect(await Cart.where({ id: recentItemCart.id }).first()).not.toBeNull()
    expect(await Cart.where({ id: existingCart.id }).first()).not.toBeNull()

    // Creating a second new cart prunes the remaining 5 abandoned carts.
    await Cart.add(product.id, 1, undefined)
    expect(await Cart.count()).toBe(5)
    expect(await CartItem.count()).toBe(4)
  })
})
