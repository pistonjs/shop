import { type Updates } from '@pistonjs/database'
import { and, asc, eq, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/durable-sqlite'
import { cartQuantityLimit } from '../forms/cart_quantity_form.js'
import { type PatternMotif } from '../../lib/patterns.js'
import {
  type Currency,
  MAX_CART_QUANTITY,
  type OrderStatus,
  type ProductStatus,
} from '../../lib/validation.js'

type StoreDatabase = ReturnType<typeof drizzle>

export interface StoreSeed {
  readonly objectId: string
  readonly name: string
  readonly tagline: string
  readonly currency: Currency
  readonly accentColor: string
  readonly categories: readonly {
    readonly name: string
    readonly slug: string
  }[]
  readonly products: readonly {
    readonly categorySlug?: string | null
    readonly name: string
    readonly slug: string
    readonly description: string
    readonly price: number
    readonly stock: number
    readonly status: ProductStatus
    readonly patternMotif: PatternMotif
    readonly patternColor1: string
    readonly patternColor2: string
    readonly patternColor3?: string | null
    readonly patternColor4?: string | null
    readonly patternScale: number
    readonly patternRotation: number
  }[]
  readonly orders: readonly {
    readonly orderNumber: string
    readonly status: OrderStatus
    readonly customerName: string
    readonly customerEmail: string
    readonly shippingAddress: string
    readonly items: readonly {
      readonly productSlug: string
      readonly quantity: number
    }[]
  }[]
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

  async setup(input: {
    objectId: string
    name: string
    tagline: string
    currency: Currency
    accentColor: string
  }): Promise<StoreProfile> {
    return StoreProfile.create(input)
  }

  async seed(data: StoreSeed): Promise<void> {
    const categories = new Map<string, Category>()
    for (const entry of data.categories) {
      categories.set(entry.slug, await Category.create(entry))
    }

    const products = new Map<string, Product>()
    for (const { categorySlug, ...fields } of data.products) {
      const category = categorySlug ? categories.get(categorySlug) : undefined
      const product = await Product.create({
        ...fields,
        categoryId: category?.id ?? null,
      })
      products.set(product.slug, product)
    }

    for (const entry of data.orders) {
      const cart = await Cart.create({ token: crypto.randomUUID() })
      const lines = entry.items.map(({ productSlug, quantity }) => {
        const product = products.get(productSlug)
        if (!product) throw new Error(`Unknown seed product: ${productSlug}`)
        return { product, quantity, lineTotal: product.price * quantity }
      })
      const totalPrice = lines.reduce((sum, line) => sum + line.lineTotal, 0)
      const order = await Order.create({
        cartId: cart.id,
        token: crypto.randomUUID(),
        orderNumber: entry.orderNumber,
        status: entry.status,
        customerName: entry.customerName,
        customerEmail: entry.customerEmail,
        shippingAddress: entry.shippingAddress,
        currency: data.currency,
        totalPrice,
      })

      for (const { product, quantity, lineTotal } of lines) {
        await OrderItem.create({
          orderId: order.id,
          productId: product.id,
          productName: product.name,
          unitPrice: product.price,
          quantity,
          lineTotal,
        })
      }
    }

    // Create the profile last so only one PublishListingJob is enqueued.
    await StoreProfile.create({
      objectId: data.objectId,
      name: data.name,
      tagline: data.tagline,
      currency: data.currency,
      accentColor: data.accentColor,
    })
  }

  addCartItem({
    cartToken,
    productId,
    quantity,
  }: {
    cartToken?: string | undefined
    productId: number
    quantity: number
  }): { cartToken?: string } {
    return this.#transaction((storeDb) => {
      const [product] = storeDb
        .select()
        .from(Product.table)
        .where(
          and(
            eq(Product.table.id, productId),
            eq(Product.table.status, 'active'),
          ),
        )
        .all()

      if (!product) throw new RecordNotFound('Product', productId)

      const [openCart] = cartToken
        ? storeDb
            .select({ id: Cart.table.id })
            .from(Cart.table)
            .where(
              and(
                eq(Cart.table.token, cartToken),
                sql`NOT EXISTS (SELECT 1 FROM orders WHERE orders.cart_id = ${Cart.table.id})`,
              ),
            )
            .all()
        : []

      const [existing] = openCart
        ? storeDb
            .select()
            .from(CartItem.table)
            .where(
              and(
                eq(CartItem.table.cartId, openCart.id),
                eq(CartItem.table.productId, productId),
              ),
            )
            .all()
        : []

      const nextQuantity = (existing?.quantity ?? 0) + quantity
      if (nextQuantity > MAX_CART_QUANTITY) {
        throw new InvalidInput({ quantity: [cartQuantityLimit] })
      }
      if (nextQuantity > product.stock) {
        const message =
          product.stock === 0
            ? `${product.name} is out of stock.`
            : `Only ${product.stock} in stock for ${product.name}.`
        throw new InvalidInput({ quantity: [message] })
      }

      const now = new Date()
      let cartId = openCart?.id
      let createdToken: string | undefined

      if (cartId === undefined) {
        createdToken = crypto.randomUUID()
        const [created] = storeDb
          .insert(Cart.table)
          .values({ token: createdToken, createdAt: now, updatedAt: now })
          .returning({ id: Cart.table.id })
          .all()
        cartId = created!.id
      }

      if (existing) {
        storeDb
          .update(CartItem.table)
          .set({ quantity: nextQuantity, updatedAt: now })
          .where(eq(CartItem.table.id, existing.id))
          .run()
      } else {
        storeDb
          .insert(CartItem.table)
          .values({
            cartId,
            productId,
            quantity: nextQuantity,
            createdAt: now,
            updatedAt: now,
          })
          .run()
      }

      return createdToken ? { cartToken: createdToken } : {}
    })
  }

  placeOrder(input: {
    cartId: number
    slug: string
    totalPrice: number
    currency: Currency
    customerName: string
    customerEmail: string
    shippingAddress: string
  }): { token: string } | null {
    return this.#transaction((storeDb) => {
      const [existing] = storeDb
        .select({ token: Order.table.token })
        .from(Order.table)
        .where(eq(Order.table.cartId, input.cartId))
        .all()
      if (existing) return { token: existing.token }

      const [profile] = storeDb.select().from(StoreProfile.table).all()
      if (!profile || profile.currency !== input.currency) return null

      const lines = storeDb
        .select({ quantity: CartItem.table.quantity, product: Product.table })
        .from(CartItem.table)
        .innerJoin(
          Product.table,
          eq(Product.table.id, CartItem.table.productId),
        )
        .where(eq(CartItem.table.cartId, input.cartId))
        .orderBy(asc(CartItem.table.id))
        .all()

      if (lines.length === 0) return null

      let subtotal = 0
      for (const { quantity, product } of lines) {
        if (product.status !== 'active' || product.stock < quantity) return null
        subtotal += product.price * quantity
      }
      if (subtotal !== input.totalPrice) return null

      const [last] = storeDb
        .select({
          maxNumber: sql<number>`COALESCE(MAX(CAST(SUBSTR(${Order.table.orderNumber}, 5) AS INTEGER)), 1000)`,
        })
        .from(Order.table)
        .all()

      const prefix = `${input.slug.replaceAll('-', '')}xxx`
        .slice(0, 3)
        .toUpperCase()
      const orderNumber = `${prefix}-${(last?.maxNumber ?? 1000) + 1}`
      const token = crypto.randomUUID()
      const now = new Date()

      const [order] = storeDb
        .insert(Order.table)
        .values({
          cartId: input.cartId,
          token,
          orderNumber,
          status: 'new',
          customerName: input.customerName,
          customerEmail: input.customerEmail,
          shippingAddress: input.shippingAddress,
          currency: profile.currency,
          totalPrice: subtotal,
          createdAt: now,
          updatedAt: now,
        })
        .returning({ id: Order.table.id, token: Order.table.token })
        .all()

      if (!order) return null

      for (const { quantity, product } of lines) {
        storeDb
          .insert(OrderItem.table)
          .values({
            orderId: order.id,
            productId: product.id,
            productName: product.name,
            unitPrice: product.price,
            quantity,
            lineTotal: product.price * quantity,
            createdAt: now,
            updatedAt: now,
          })
          .run()

        storeDb
          .update(Product.table)
          .set({ stock: product.stock - quantity, updatedAt: now })
          .where(eq(Product.table.id, product.id))
          .run()
      }

      return { token: order.token }
    })
  }

  updateOrderStatus(orderId: number, status: OrderStatus): boolean {
    return this.#transaction((storeDb) => {
      const [order] = storeDb
        .select({ id: Order.table.id, status: Order.table.status })
        .from(Order.table)
        .where(eq(Order.table.id, orderId))
        .all()

      if (!order) throw new RecordNotFound('Order', orderId)

      if (status === 'cancelled') {
        if (order.status === 'cancelled') return true

        const now = new Date()
        const items = storeDb
          .select({
            productId: OrderItem.table.productId,
            quantity: OrderItem.table.quantity,
          })
          .from(OrderItem.table)
          .where(eq(OrderItem.table.orderId, orderId))
          .all()

        for (const item of items) {
          if (item.productId === null) continue
          storeDb
            .update(Product.table)
            .set({
              stock: sql`${Product.table.stock} + ${item.quantity}`,
              updatedAt: now,
            })
            .where(eq(Product.table.id, item.productId))
            .run()
        }

        storeDb
          .update(Order.table)
          .set({ status: 'cancelled', updatedAt: now })
          .where(eq(Order.table.id, orderId))
          .run()

        return true
      }

      if (order.status === 'cancelled') return false

      storeDb
        .update(Order.table)
        .set({ status, updatedAt: new Date() })
        .where(eq(Order.table.id, orderId))
        .run()

      return true
    })
  }

  async adjustProductStock(
    productId: number,
    changes: Updates<Product>,
    delta: number,
  ): Promise<boolean> {
    const updated = this.#transaction((storeDb) => {
      const [product] = storeDb
        .select({ id: Product.table.id, stock: Product.table.stock })
        .from(Product.table)
        .where(eq(Product.table.id, productId))
        .all()

      if (!product) throw new RecordNotFound('Product', productId)

      const nextStock = product.stock + delta
      if (nextStock < 0) return false

      try {
        storeDb
          .update(Product.table)
          .set({ ...changes, stock: nextStock, updatedAt: new Date() })
          .where(eq(Product.table.id, productId))
          .run()
      } catch (error) {
        if (isUniqueSlugError(error)) {
          throw new InvalidInput({ slug: ['Already taken'] })
        }
        throw error
      }

      return true
    })

    if (updated) await StoreProfile.enqueueListing()

    return updated
  }

  deleteCategory(categoryId: number): void {
    this.#transaction((storeDb) => {
      const [category] = storeDb
        .select({ id: Category.table.id })
        .from(Category.table)
        .where(eq(Category.table.id, categoryId))
        .all()

      if (!category) throw new RecordNotFound('Category', categoryId)

      storeDb
        .update(Product.table)
        .set({ categoryId: null, updatedAt: new Date() })
        .where(eq(Product.table.categoryId, categoryId))
        .run()

      storeDb
        .delete(Category.table)
        .where(eq(Category.table.id, categoryId))
        .run()
    })
  }

  #transaction<T>(run: (storeDb: StoreDatabase) => T): T {
    const storeDb = drizzle(this.ctx.storage)
    return this.ctx.storage.transactionSync(() => run(storeDb))
  }
}

function isUniqueSlugError(error: unknown): boolean {
  for (let current = error; current instanceof Error; current = current.cause) {
    if (current.message.includes('UNIQUE constraint failed: products.slug')) {
      return true
    }
  }
  return false
}
