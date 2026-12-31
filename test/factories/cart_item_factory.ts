export const CartItemFactory = factory(CartItem, async ({ values }) => ({
  cartId: values.cartId ?? (await CartFactory.create()).id,
  productId: values.productId ?? (await ProductFactory.create()).id,
  quantity: 1,
}))
