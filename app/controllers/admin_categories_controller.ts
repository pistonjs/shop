export class AdminCategoriesController extends AdminController {
  async index() {
    const store = await StoreProfile.forSlug(this.params.store)
    const categories = await Category.order('name', 'asc').include('products')

    return this.render(AdminCategoriesIndex, { store, categories })
  }

  async new() {
    const store = await StoreProfile.forSlug(this.params.store)

    return this.render(AdminCategoriesNew, {
      store,
      form: this.form(Category),
    })
  }

  async create() {
    const store = await StoreProfile.forSlug(this.params.store)
    const input = await this.params.permit(Category, 'name', 'slug')
    await Category.create(input)

    return this.redirect(pathTo(AdminCategoriesController, 'index', store.slug))
  }

  async edit() {
    const store = await StoreProfile.forSlug(this.params.store)
    const category = await Category.find(this.params.id)

    return this.render(AdminCategoriesEdit, {
      store,
      category,
      form: this.form(category),
    })
  }

  async update() {
    const store = await StoreProfile.forSlug(this.params.store)
    const category = await Category.find(this.params.id)
    const input = await this.params.permit(category, 'name', 'slug')
    await category.update(input)

    return this.redirect(pathTo(AdminCategoriesController, 'index', store.slug))
  }

  async destroy() {
    const store = await StoreProfile.forSlug(this.params.store)
    const category = await Category.find(this.params.id)
    await Store.get(store.objectId).deleteCategory(category.id)

    return this.redirect(pathTo(AdminCategoriesController, 'index', store.slug))
  }
}
