import { type Updates } from '@pistonjs/database'
import { and, between, eq, sql } from 'drizzle-orm'
import * as z from 'zod'
import { MAX_PRODUCT_STOCK } from '../../lib/validation.js'

const stockEditSchema = z.object({
  stockBefore: z.int().min(0).max(MAX_PRODUCT_STOCK).optional(),
})

const PERMITTED_FIELDS = [
  'name',
  'slug',
  'categoryId',
  'description',
  'price',
  'stock',
  'status',
  'patternMotif',
  'patternColor1',
  'patternColor2',
  'patternColor3',
  'patternColor4',
  'patternScale',
  'patternRotation',
] as const

export class AdminProductsController extends AdminController {
  async index() {
    const store = await Store.findBySlug(this.params.store)
    const products = await Product.where({ storeId: store.id })
      .order('id', 'desc')
      .include('category')

    return this.render(AdminProductsIndex, { store, products })
  }

  async new() {
    const store = await Store.findBySlug(this.params.store)
    const categories = await Category.where({ storeId: store.id }).order(
      'name',
      'asc',
    )

    return this.render(AdminProductsNew, {
      store,
      categories,
      form: this.form(Product),
    })
  }

  async create() {
    const store = await Store.findBySlug(this.params.store)
    const input = await this.params.permit(Product, ...PERMITTED_FIELDS)

    await this.checkCategory(store.id, input.categoryId)

    const product = await Product.create({ ...input, storeId: store.id })

    return this.redirect(
      pathTo(AdminProductsController, 'edit', store.slug, product.id),
    )
  }

  async edit() {
    const store = await Store.findBySlug(this.params.store)
    const product = await Product.where({ storeId: store.id }).find(
      this.params.id,
    )
    const { stockBefore } = await this.params.parse(stockEditSchema)

    return this.renderEdit(store, product, { stockBefore })
  }

  async update() {
    const store = await Store.findBySlug(this.params.store)
    const product = await Product.where({ storeId: store.id }).find(
      this.params.id,
    )

    const input = await this.params.permit(product, ...PERMITTED_FIELDS)

    await this.checkCategory(store.id, input.categoryId)

    const { stock, ...changes } = input
    const { stockBefore } = await this.params.parse(stockEditSchema)
    let error: InvalidInput | undefined

    if (stock === undefined) {
      await product.update(changes)
    } else if (stockBefore === undefined) {
      error = new InvalidInput({
        stock: ['Reload the product before changing stock.'],
      })
    } else if (stock === stockBefore) {
      await product.update(changes)
    } else {
      error = await this.adjustProductStock(
        product,
        changes,
        stock - stockBefore,
      )
    }

    if (error) {
      if (!this.wantsHtml) throw error

      return this.renderEdit(store, product, { stockBefore, error })
    }

    return this.redirect(
      pathTo(AdminProductsController, 'edit', store.slug, product.id),
    )
  }

  async archive() {
    const store = await Store.findBySlug(this.params.store)
    const product = await Product.where({ storeId: store.id }).find(
      this.params.id,
    )
    await product.update({ status: 'archived' })

    return this.redirect(pathTo(AdminProductsController, 'index', store.slug))
  }

  async restore() {
    const store = await Store.findBySlug(this.params.store)
    const product = await Product.where({ storeId: store.id }).find(
      this.params.id,
    )
    await product.update({ status: 'draft' })

    return this.redirect(
      pathTo(AdminProductsController, 'edit', store.slug, product.id),
    )
  }

  private async renderEdit(
    store: Store,
    product: Product,
    {
      stockBefore,
      error,
    }: {
      stockBefore: number | undefined
      error?: InvalidInput
    },
  ): Promise<Response> {
    const categories = await Category.where({ storeId: store.id }).order('name')

    return this.render(
      AdminProductsEdit,
      {
        store,
        product,
        categories,
        form: this.form(product, error),
        stockBefore: stockBefore ?? product.stock,
      },
      error ? { status: 422 } : undefined,
    )
  }

  private async checkCategory(
    storeId: number,
    categoryId: number | null | undefined,
  ): Promise<void> {
    if (categoryId == null) return

    const category = await Category.where({ storeId, id: categoryId }).first()
    if (!category) throw new InvalidInput({ categoryId: ['Does not exist'] })
  }

  private async adjustProductStock(
    product: Product,
    changes: Updates<Product>,
    delta: number,
  ): Promise<InvalidInput | undefined> {
    const { table } = Product
    const nextStock = sql`${table.stock} + ${delta}`

    try {
      const [updated] = await db()
        .update(table)
        .set({ ...changes, stock: nextStock })
        .where(
          and(
            eq(table.id, product.id),
            between(nextStock, 0, MAX_PRODUCT_STOCK),
          ),
        )
        .returning({ id: table.id })

      if (!updated) {
        return new InvalidInput({
          stock: ['Stock changed. Reload the product before changing stock.'],
        })
      }
    } catch (error) {
      const cause = error instanceof Error ? error.cause : undefined
      if (
        cause instanceof Error &&
        cause.message.includes(
          'UNIQUE constraint failed: products.store_id, products.slug',
        )
      ) {
        return new InvalidInput({ slug: ['Already taken'] })
      }
      if (
        cause instanceof Error &&
        cause.message.includes('FOREIGN KEY constraint failed')
      ) {
        return new InvalidInput({ categoryId: ['Does not exist'] })
      }

      throw error
    }
  }
}
