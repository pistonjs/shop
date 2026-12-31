import { and, eq } from 'drizzle-orm'

export class AdminCategoriesController extends AdminController {
  async index() {
    const store = await Store.findBySlug(this.params.store)
    const [categories, products] = await Promise.all([
      Category.where({ storeId: store.id }).order('name', 'asc'),
      Product.where({ storeId: store.id }),
    ])

    const counts = new Map<number, number>()

    for (const product of products) {
      if (product.categoryId !== null) {
        counts.set(
          product.categoryId,
          (counts.get(product.categoryId) ?? 0) + 1,
        )
      }
    }

    return this.render(AdminCategoriesIndex, { store, categories, counts })
  }

  async new() {
    const store = await Store.findBySlug(this.params.store)

    return this.render(AdminCategoriesNew, {
      store,
      form: this.form(Category),
    })
  }

  async create() {
    const store = await Store.findBySlug(this.params.store)
    const input = await this.params.permit(Category, 'name', 'slug')
    await Category.create({ ...input, storeId: store.id })

    return this.redirect(pathTo(AdminCategoriesController, 'index', store.slug))
  }

  async edit() {
    const store = await Store.findBySlug(this.params.store)
    const category = await Category.where({ storeId: store.id }).find(
      this.params.id,
    )

    return this.render(AdminCategoriesEdit, {
      store,
      category,
      form: this.form(category),
    })
  }

  async update() {
    const store = await Store.findBySlug(this.params.store)
    const category = await Category.where({ storeId: store.id }).find(
      this.params.id,
    )
    const input = await this.params.permit(category, 'name', 'slug')
    await category.update(input)

    return this.redirect(pathTo(AdminCategoriesController, 'index', store.slug))
  }

  async destroy() {
    const store = await Store.findBySlug(this.params.store)
    const category = await Category.where({ storeId: store.id }).find(
      this.params.id,
    )

    const unlinkProducts = db()
      .update(Product.table)
      .set({ categoryId: null, updatedAt: new Date() })
      .where(
        and(
          eq(Product.table.storeId, store.id),
          eq(Product.table.categoryId, category.id),
        ),
      )

    const deleteCategory = db()
      .delete(Category.table)
      .where(
        and(
          eq(Category.table.id, category.id),
          eq(Category.table.storeId, store.id),
        ),
      )

    await db().batch([unlinkProducts, deleteCategory])

    return this.redirect(pathTo(AdminCategoriesController, 'index', store.slug))
  }
}
