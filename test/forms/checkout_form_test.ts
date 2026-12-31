import { expect, test } from 'vitest'

test('validates and normalizes checkout form input', () => {
  const valid = CheckoutForm['~schema'].parse({
    totalPrice: 2500,
    currency: 'EUR',
    customerName: '  Hannah Lind  ',
    customerEmail: 'HANNAH@EXAMPLE.COM',
    shippingAddress: '  14 Canal Street, Bristol BS1 4AA  ',
  })

  const form = new CheckoutForm(valid)
  expect(form.totalPrice).toBe(2500)
  expect(form.currency).toBe('EUR')
  expect(form.customerName).toBe('Hannah Lind')
  expect(form.customerEmail).toBe('hannah@example.com')
  expect(form.shippingAddress).toBe('14 Canal Street, Bristol BS1 4AA')

  expect(
    CheckoutForm['~schema'].safeParse({
      totalPrice: 2500,
      currency: 'EUR',
      customerName: '   ',
      customerEmail: 'not-an-email',
      shippingAddress: '123',
    }).success,
  ).toBe(false)
  expect(
    CheckoutForm['~schema'].safeParse({ ...valid, currency: 'XXX' }).success,
  ).toBe(false)
})
