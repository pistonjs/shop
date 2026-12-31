import { expect, test } from 'vitest'

test('creates an order and hides its token from JSON serialization', async () => {
  const order = await OrderFactory.create({
    customerEmail: 'Buyer@Example.com',
  })

  expect(order.customerEmail).toBe('buyer@example.com')

  const serialized = JSON.parse(JSON.stringify(order)) as Record<
    string,
    unknown
  >
  expect(serialized.orderNumber).toBe(order.orderNumber)
  expect(serialized.token).toBeUndefined()
})
