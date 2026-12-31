import { expect, test } from 'vitest'

test('creates a cart and hides its token from JSON serialization', async () => {
  const cart = await CartFactory.create()

  expect(cart.token.length).toBeGreaterThanOrEqual(32)
  const serialized = JSON.parse(JSON.stringify(cart)) as Record<string, unknown>
  expect(serialized.token).toBeUndefined()
})
