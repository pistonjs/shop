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

test('a new cart deletes at most 20 carts whose cookie has expired and keeps the others', async () => {
  const store = await createStore()

  await runInObject(Store, store.id, async (object) => {
    const product = await ProductFactory.create({ stock: 99, status: 'active' })
    const productId = product.id
    const createCart = async (ageInDays: number): Promise<Cart> => {
      const cart = await CartFactory.create()
      object.ctx.storage.sql.exec(
        'UPDATE carts SET created_at = ? WHERE id = ?',
        Date.now() - ageInDays * DAY_MS,
        cart.id,
      )
      return cart
    }

    for (let index = 0; index < 25; index++) {
      const cart = await createCart(31)
      await CartItemFactory.create({ cartId: cart.id, productId })
    }
    const ordered = await createCart(31)
    await OrderFactory.create({ cartId: ordered.id })
    const open = await createCart(29)
    await CartItemFactory.create({ cartId: open.id, productId })

    await Cart.add(productId, 1, open.token)
    expect(await Cart.count()).toBe(27)

    await Cart.add(productId, 1, undefined)
    expect(await Cart.count()).toBe(8)

    await Cart.add(productId, 1, undefined)
    expect(await Cart.count()).toBe(4)
    expect(await Cart.where({ id: [ordered.id, open.id] }).count()).toBe(2)
    expect(await CartItem.count()).toBe(3)
  })
})
