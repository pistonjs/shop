import { expect, test } from 'vitest'
import { createStore } from '../support/store_helper.js'

test('creates an order and hides its token from JSON serialization', async () => {
  const store = await createStore()

  await runInObject(Store, store.id, async () => {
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
})

test('a cart can belong to only one order', async () => {
  const store = await createStore()

  await runInObject(Store, store.id, async () => {
    const order = await OrderFactory.create()

    await expect(
      OrderFactory.create({ cartId: order.cartId }),
    ).rejects.toMatchObject({ errors: { cartId: ['Already taken'] } })
  })
})
