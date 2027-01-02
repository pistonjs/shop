import { expect, test } from 'vitest'
import { createStore } from '../support/store_helper.js'

test('copies order item fields', async () => {
  const store = await createStore()

  await runInObject(Store, store.id, async () => {
    const item = await OrderItemFactory.create({
      productName: 'Ochre Lozenge',
      unitPrice: 4800,
      quantity: 2,
      lineTotal: 9600,
    })

    expect(item.productName).toBe('Ochre Lozenge')
    expect(item.lineTotal).toBe(9600)
  })
})
