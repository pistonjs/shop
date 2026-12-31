export const OrderItemFactory = factory(
  OrderItem,
  async ({ index, values }) => ({
    orderId: values.orderId ?? (await OrderFactory.create()).id,
    productId: values.productId ?? null,
    productName: `Item ${index}`,
    unitPrice: 2500,
    quantity: 1,
    lineTotal: 2500,
  }),
)
