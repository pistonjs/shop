import { expect, test } from 'vitest'

test('validates and normalizes checkout form input', () => {
  const valid = CheckoutForm['~schema'].parse({
    customerName: '  Hannah Lind  ',
    customerEmail: 'HANNAH@EXAMPLE.COM',
    shippingAddress: '  14 Canal Street, Bristol BS1 4AA  ',
  })

  const form = new CheckoutForm(valid)
  expect(form.customerName).toBe('Hannah Lind')
  expect(form.customerEmail).toBe('hannah@example.com')
  expect(form.shippingAddress).toBe('14 Canal Street, Bristol BS1 4AA')

  expect(
    CheckoutForm['~schema'].safeParse({
      customerName: '   ',
      customerEmail: 'not-an-email',
      shippingAddress: '123',
    }).success,
  ).toBe(false)
})
