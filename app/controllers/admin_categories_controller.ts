export class AdminCategoriesController extends ApplicationController {
  async index() {
    const categories = await Category.order('name', 'asc').include('products')

    return this.render(AdminCategoriesIndex, {
      store: await StoreProfile.current(),
      slug: this.params.store,
      categories,
    })
  }

  async new() {
    return this.render(AdminCategoriesNew, {
      store: await StoreProfile.current(),
      slug: this.params.store,
      form: this.form(Category),
    })
  }

  async create() {
    const input = await this.params.permit(Category, 'name', 'slug')
    await Category.create(input)

    return this.redirect(
      pathTo(AdminCategoriesController, 'index', this.params.store),
    )
  }

  async edit() {
    const category = await Category.find(this.params.id)

    return this.render(AdminCategoriesEdit, {
      store: await StoreProfile.current(),
      slug: this.params.store,
      category,
      form: this.form(category),
    })
  }

  async update() {
    const category = await Category.find(this.params.id)
    const input = await this.params.permit(category, 'name', 'slug')
    await category.update(input)

    return this.redirect(
      pathTo(AdminCategoriesController, 'index', this.params.store),
    )
  }

  async destroy() {
    const category = await Category.find(this.params.id)
    await category.deleteKeepingProducts()

    return this.redirect(
      pathTo(AdminCategoriesController, 'index', this.params.store),
    )
  }
}
