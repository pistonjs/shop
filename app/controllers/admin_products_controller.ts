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

export class AdminProductsController extends ApplicationController {
  async index() {
    const products = await Product.order('id', 'desc').include('category')

    return this.render(AdminProductsIndex, {
      store: await StoreProfile.current(),
      slug: this.params.store,
      products,
    })
  }

  async new() {
    const categories = await Category.order('name', 'asc')

    return this.render(AdminProductsNew, {
      store: await StoreProfile.current(),
      slug: this.params.store,
      categories,
      form: this.form(Product),
    })
  }

  async create() {
    const input = await this.params.permit(Product, ...PERMITTED_FIELDS)

    await this.checkCategory(input.categoryId)

    const product = await Product.create(input)

    return this.catalogChanged(
      pathTo(AdminProductsController, 'edit', this.params.store, product.id),
    )
  }

  async edit() {
    const product = await Product.find(this.params.id)
    return this.renderEdit(product, { stockBefore: product.stock })
  }

  async update() {
    const product = await Product.find(this.params.id)

    const { stockBefore } = await this.params.parse(stockEditSchema)
    let stockConflict = false

    try {
      const { stock, ...changes } = await this.params.permit(
        product,
        ...PERMITTED_FIELDS,
      )
      await this.checkCategory(changes.categoryId)

      if (stock === undefined || stock === stockBefore) {
        await product.update(changes)
      } else {
        if (stockBefore === undefined) {
          throw new InvalidInput({
            stock: ['Reload the product before changing stock.'],
          })
        }

        // Apply the difference from the stock the admin saw so sales still count.
        stockConflict = !(await product.adjustStock(
          stock - stockBefore,
          changes,
        ))
      }
    } catch (error) {
      if (
        !this.wantsHtml ||
        !(error instanceof InvalidInput || error instanceof RecordInvalid)
      ) {
        throw error
      }

      return this.renderEdit(product, {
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

      return this.renderEdit(product, {
        stockBefore: product.stock,
        stockConflict,
        error,
      })
    }

    return this.catalogChanged(
      pathTo(AdminProductsController, 'edit', this.params.store, product.id),
    )
  }

  async archive() {
    const product = await Product.find(this.params.id)
    await product.update({ status: 'archived' })

    return this.catalogChanged(
      pathTo(AdminProductsController, 'index', this.params.store),
    )
  }

  async restore() {
    const product = await Product.find(this.params.id)
    await product.update({ status: 'draft' })

    return this.catalogChanged(
      pathTo(AdminProductsController, 'edit', this.params.store, product.id),
    )
  }

  private async catalogChanged(redirectTo: string): Promise<Response> {
    await PublishListingJob.later()
    return this.redirect(redirectTo)
  }

  private async renderEdit(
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
    const categories = await Category.order('name')

    return this.render(
      AdminProductsEdit,
      {
        store: await StoreProfile.current(),
        slug: this.params.store,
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
    categoryId: number | null | undefined,
  ): Promise<void> {
    if (categoryId == null) return

    const category = await Category.where({ id: categoryId }).first()
    if (!category) throw new InvalidInput({ categoryId: ['Does not exist'] })
  }
}
