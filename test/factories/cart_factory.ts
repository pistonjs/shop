export const CartFactory = factory(Cart, () => ({
  token: crypto.randomUUID(),
}))
