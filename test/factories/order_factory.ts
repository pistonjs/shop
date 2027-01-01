export const OrderFactory = factory(Order, async ({ index, values }) => {
  const cart = values.cartId
    ? await Cart.find(values.cartId)
    : await CartFactory.create()

  return {
    cartId: cart.id,
    token: crypto.randomUUID(),
    orderNumber: `ORD-${1000 + index}`,
    status: 'new' as const,
    customerName: `Customer ${index}`,
    customerEmail: `customer${index}@example.com`,
    shippingAddress: `${index} Canal Street, Bristol BS1 4AA`,
    currency: 'USD' as const,
    totalPrice: 2500,
  }
})
