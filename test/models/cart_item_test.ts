import { expect, test } from 'vitest'
import { createStore } from '../support/store_helper.js'

test('enforces valid cart item quantities', async () => {
  const store = await createStore()

  await runInObject(Store, store.id, async () => {
    const item = await CartItemFactory.create({ quantity: 2 })
    expect(item.quantity).toBe(2)

    await expect(CartItemFactory.create({ quantity: 0 })).rejects.toThrow(
      RecordInvalid,
    )
  })
})
