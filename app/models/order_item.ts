export class OrderItem extends ApplicationModel.fields({
  order: belongsTo(() => Order).required(),
  product: belongsTo(() => Product),
  productName: string().required().max(120),
  unitPrice: integer().required().min(0),
  quantity: integer().required().min(1),
  lineTotal: integer().required().min(0),
}) {}
