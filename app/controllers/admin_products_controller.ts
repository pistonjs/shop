import * as z from 'zod'
import { type StoreView } from '../models/store_profile.js'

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
    const store = await StoreProfile.forSlug(this.params.store)
    const products = await Product.order('id', 'desc').include('category')

    return this.render(AdminProductsIndex, { store, products })
  }

  async new() {
    const store = await StoreProfile.forSlug(this.params.store)
    const categories = await Category.order('name', 'asc')

    return this.render(AdminProductsNew, {
      store,
      categories,
      form: this.form(Product),
    })
  }

  async create() {
    const store = await StoreProfile.forSlug(this.params.store)
    const input = await this.params.permit(Product, ...PERMITTED_FIELDS)

    await this.checkCategory(input.categoryId)

    const product = await Product.create(input)

    return this.redirect(
      pathTo(AdminProductsController, 'edit', store.slug, product.id),
    )
  }

  async edit() {
    const store = await StoreProfile.forSlug(this.params.store)
    const product = await Product.find(this.params.id)
    return this.renderEdit(store, product, { stockBefore: product.stock })
  }

  async update() {
    const store = await StoreProfile.forSlug(this.params.store)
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

        stockConflict = !(await Store.get(store.objectId).adjustProductStock(
          product.id,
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
    const store = await StoreProfile.forSlug(this.params.store)
    const product = await Product.find(this.params.id)
    await product.update({ status: 'archived' })

    return this.redirect(pathTo(AdminProductsController, 'index', store.slug))
  }

  async restore() {
    const store = await StoreProfile.forSlug(this.params.store)
    const product = await Product.find(this.params.id)
    await product.update({ status: 'draft' })

    return this.redirect(
      pathTo(AdminProductsController, 'edit', store.slug, product.id),
    )
  }

  private async renderEdit(
    store: StoreView,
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
    categoryId: number | null | undefined,
  ): Promise<void> {
    if (categoryId == null) return

    const category = await Category.where({ id: categoryId }).first()
    if (!category) throw new InvalidInput({ categoryId: ['Does not exist'] })
  }
}
