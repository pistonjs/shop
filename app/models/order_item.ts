export class OrderItem extends ApplicationModel.fields({
  order: belongsTo(() => Order).required(),
  product: belongsTo(() => Product),
  productName: string().required().max(120),
  unitPrice: integer().required().min(0),
  quantity: integer().required().min(1),
  lineTotal: integer().required().min(0),
}) {
  static snapshot(
    product: Product,
    quantity: number,
  ): Omit<ConstructorParameters<typeof OrderItem>[0], 'orderId'> {
    return {
      productId: product.id,
      productName: product.name,
      unitPrice: product.price,
      quantity,
      lineTotal: product.price * quantity,
    }
  }
}
