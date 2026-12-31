import { expect, test } from 'vitest'

test('copies order item fields', async () => {
  const item = await OrderItemFactory.create({
    productName: 'Ochre Lozenge',
    unitPrice: 4800,
    quantity: 2,
    lineTotal: 9600,
  })

  expect(item.productName).toBe('Ochre Lozenge')
  expect(item.lineTotal).toBe(9600)
})
