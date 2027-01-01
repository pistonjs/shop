export type StoreSeed = ConstructorParameters<typeof StoreProfile>[0] & {
  readonly categories: readonly ConstructorParameters<typeof Category>[0][]
  readonly products: readonly (Omit<
    ConstructorParameters<typeof Product>[0],
    'categoryId'
  > & { readonly categorySlug?: string | null })[]
  readonly orders: readonly (Pick<
    Order,
    | 'orderNumber'
    | 'status'
    | 'customerName'
    | 'customerEmail'
    | 'shippingAddress'
  > & {
    readonly items: readonly { productSlug: string; quantity: number }[]
  })[]
}

export class Store extends ApplicationObject {
  static lookup = ['slug'] as const
  static models = [
    StoreProfile,
    Category,
    Product,
    Cart,
    CartItem,
    Order,
    OrderItem,
  ]

  async seed({
    categories,
    products,
    orders,
    ...profile
  }: StoreSeed): Promise<void> {
    await this.transaction(async () => {
      if (await StoreProfile.first()) return

      const categoryIds = new Map<string, number>()
      for (const input of categories) {
        const category = await Category.create(input)
        categoryIds.set(category.slug, category.id)
      }

      const productsBySlug = new Map<string, Product>()
      for (const { categorySlug, ...input } of products) {
        const product = await Product.create({
          ...input,
          categoryId: categorySlug
            ? (categoryIds.get(categorySlug) ?? null)
            : null,
        })
        productsBySlug.set(product.slug, product)
      }

      for (const { items, ...input } of orders) {
        const lines = items.map(({ productSlug, quantity }) => {
          const product = productsBySlug.get(productSlug)
          if (!product) throw new Error(`Unknown seed product: ${productSlug}`)
          return OrderItem.snapshot(product, quantity)
        })
        const cart = await Cart.create({ token: crypto.randomUUID() })
        const order = await Order.create({
          ...input,
          cartId: cart.id,
          token: crypto.randomUUID(),
          currency: profile.currency,
          totalPrice: lines.reduce((sum, line) => sum + line.lineTotal, 0),
        })

        for (const line of lines) {
          await OrderItem.create({ ...line, orderId: order.id })
        }
      }

      await StoreProfile.create(profile)
    })

    // If seeding stopped after the object committed, the listing may still be missing.
    const listing = await StoreListing.where({ objectId: this.id }).first()
    if (!listing) await PublishListingJob.now()
  }
}
