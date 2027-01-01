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

test('placing an order without a cart throws a base input error', async () => {
  const store = await createStore()

  await runInObject(Store, store.id, async () => {
    await expect(
      Order.place(undefined, store.slug, {
        customerName: 'Demo Buyer',
        customerEmail: 'buyer@example.com',
        shippingAddress: '10 Sample Lane',
        currency: store.currency,
        totalPrice: 0,
      }),
    ).rejects.toMatchObject({
      name: 'InvalidInput',
      errors: {
        base: ['Your cart is empty. Add an item before placing an order.'],
      },
    })
  })
})
