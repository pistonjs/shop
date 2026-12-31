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

    if (input.categoryId !== null && input.categoryId !== undefined) {
      const category = await Category.where({
        id: input.categoryId,
        storeId: store.id,
      }).first()

      if (!category) {
        throw new InvalidInput({ categoryId: ['Does not exist'] })
      }
    }

    const product = await Product.create({ ...input, storeId: store.id })

    return this.redirect(
      pathTo(AdminProductsController, 'edit', store.slug, product.id),
    )
  }

  async edit() {
    const store = await Store.findBySlug(this.params.store)
    const [product, categories] = await Promise.all([
      Product.where({ storeId: store.id }).find(this.params.id),
      Category.where({ storeId: store.id }).order('name', 'asc'),
    ])

    return this.render(AdminProductsEdit, {
      store,
      product,
      categories,
      form: this.form(product),
    })
  }

  async update() {
    const store = await Store.findBySlug(this.params.store)
    const product = await Product.where({ storeId: store.id }).find(
      this.params.id,
    )

    const input = await this.params.permit(product, ...PERMITTED_FIELDS)

    if (input.categoryId !== null && input.categoryId !== undefined) {
      const category = await Category.where({
        id: input.categoryId,
        storeId: store.id,
      }).first()

      if (!category) {
        throw new InvalidInput({ categoryId: ['Does not exist'] })
      }
    }

    await product.update(input)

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
}
