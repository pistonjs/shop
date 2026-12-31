import * as z from 'zod'

const stockEditSchema = z.object({
  stockBefore: z.int().min(0).optional(),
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
    return this.renderEdit(store, product, { stockBefore: product.stock })
  }

  async update() {
    const store = await Store.findBySlug(this.params.store)
    const product = await Product.where({ storeId: store.id }).find(
      this.params.id,
    )

    const { stockBefore } = await this.params.parse(stockEditSchema)
    let stockConflict = false

    try {
      const { stock, ...changes } = await this.params.permit(
        product,
        ...PERMITTED_FIELDS,
      )
      await this.checkCategory(store.id, changes.categoryId)

      if (stock === undefined || stock === stockBefore) {
        await product.update(changes)
      } else {
        if (stockBefore === undefined) {
          throw new InvalidInput({
            stock: ['Reload the product before changing stock.'],
          })
        }

        stockConflict = !(await product.adjustStock(
          changes,
          stock - stockBefore,
        ))
      }
    } catch (error) {
      if (
        !this.wantsHtml ||
        !(error instanceof InvalidInput || error instanceof RecordInvalid)
      ) {
        throw error
      }

      return this.renderEdit(store, product, {
        stockBefore: stockBefore ?? product.stock,
        error,
      })
    }

    if (stockConflict) {
      await product.reload()
      const error = new InvalidInput({
        stock: [
          `Stock changed. Current stock is ${product.stock}. Enter the new stock.`,
        ],
      })
      if (!this.wantsHtml) throw error

      return this.renderEdit(store, product, {
        stockBefore: product.stock,
        stockConflict,
        error,
      })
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
      stockConflict,
      error,
    }: {
      stockBefore: number
      stockConflict?: boolean
      error?: InvalidInput | RecordInvalid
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
        stockBefore,
        stockConflict,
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
}
