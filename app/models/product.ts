import { type Query, type Updates } from '@pistonjs/database'
import { and, eq, gte, sql } from 'drizzle-orm'
import { patternMotifSchema } from '../../lib/patterns.js'
import {
  hexColorSchema,
  productStatusSchema,
  slugSchema,
} from '../../lib/validation.js'

export class Product extends ApplicationModel.fields({
  store: belongsTo(() => Store).required(),
  category: belongsTo(() => Category),
  name: string().required().max(100),
  slug: string().required().max(80).check(slugSchema),
  description: text().required().max(2000),
  price: integer().required().min(1).max(100_000_000),
  stock: integer().required().min(0),
  status: string().required().check(productStatusSchema).default('draft'),
  patternMotif: string()
    .required()
    .check(patternMotifSchema)
    .default('quarrel'),
  patternColor1: string().required().check(hexColorSchema),
  patternColor2: string().required().check(hexColorSchema),
  patternColor3: string().check(hexColorSchema),
  patternColor4: string().check(hexColorSchema),
  patternScale: integer().required().min(20).max(200).default(64),
  patternRotation: integer().required().min(0).max(359).default(0),
}) {
  cartItems = hasMany(() => CartItem, { onDelete: 'delete' })
  orderItems = hasMany(() => OrderItem)

  static activeForStore(storeId: number): Query<Product> {
    return this.where({ storeId, status: 'active' })
  }

  async adjustStock(
    changes: Updates<Product>,
    delta: number,
  ): Promise<boolean> {
    const { table } = Product
    const nextStock = sql`${table.stock} + ${delta}`

    try {
      const [updated] = await db()
        .update(table)
        .set({ ...changes, stock: nextStock })
        .where(and(eq(table.id, this.id), gte(nextStock, 0)))
        .returning({ id: table.id })

      return updated !== undefined
    } catch (error) {
      const cause = error instanceof Error ? error.cause : undefined
      if (
        cause instanceof Error &&
        cause.message.includes(
          'UNIQUE constraint failed: products.store_id, products.slug',
        )
      ) {
        throw new InvalidInput({ slug: ['Already taken'] })
      }

      throw error
    }
  }
}
