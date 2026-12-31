import { expect, test } from 'vitest'

test('enforces valid cart item quantities', async () => {
  const item = await CartItemFactory.create({ quantity: 2 })
  expect(item.quantity).toBe(2)

  await expect(CartItemFactory.create({ quantity: 0 })).rejects.toThrow(
    RecordInvalid,
  )
})
