import { type StoreListingSnapshot } from '../models/store_listing.js'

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

  async initialize(name: string): Promise<void> {
    await StoreProfile.create({
      name,
      tagline: `Welcome to ${name}.`,
      currency: 'USD',
      accentColor: '#1d4e4f',
    })
  }

  async profileName(): Promise<string | null> {
    return (await StoreProfile.first())?.name ?? null
  }

  async listingSnapshot(): Promise<StoreListingSnapshot | null> {
    return this.transaction(async () => {
      const profile = await StoreProfile.first()
      if (!profile) return null

      const active = Product.active()
      const [productCount, sampleProducts] = await Promise.all([
        active.count(),
        active.order('id', 'asc').limit(3),
      ])

      // Give snapshots distinct millisecond timestamps even when the clock ties.
      const clockKey = 'listingSnapshotTime'
      const clock = this.ctx.storage.kv
      const previous = clock.get<number>(clockKey) ?? 0
      const time = Math.max(Date.now(), previous + 1)
      clock.put(clockKey, time)

      return {
        objectId: this.id,
        name: profile.name,
        tagline: profile.tagline,
        currency: profile.currency,
        accentColor: profile.accentColor,
        productCount,
        samples: sampleProducts.map((product) => ({
          id: product.id,
          patternMotif: product.patternMotif,
          patternColor1: product.patternColor1,
          patternColor2: product.patternColor2,
          patternColor3: product.patternColor3,
          patternColor4: product.patternColor4,
          patternScale: product.patternScale,
          patternRotation: product.patternRotation,
        })),
        updatedAt: new Date(time),
      }
    })
  }

  async seed(
    { categories, products, orders, ...profile }: StoreSeed,
    { reset = false }: { reset?: boolean } = {},
  ): Promise<void> {
    await this.transaction(async () => {
      if (reset) {
        // Delete child tables before parents to satisfy SQLite foreign keys.
        for (const table of [
          'order_items',
          'orders',
          'cart_items',
          'carts',
          'products',
          'categories',
          'store_profiles',
        ]) {
          this.ctx.storage.sql.exec(`DELETE FROM ${table}`)
        }
      } else if (await StoreProfile.first()) {
        return
      }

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

    // Refresh the D1 summary after a reset or if a previous seed stopped early.
    if (reset || !(await StoreListing.where({ objectId: this.id }).first())) {
      await PublishListingJob.now()
    }
  }
}
