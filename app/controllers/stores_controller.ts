import * as z from 'zod'
import { isAdminOpen } from '../../lib/admin_gate.js'
import { loadStoreCart } from '../../lib/cart_store.js'

const filterSchema = z.object({
  category: z.string().trim().optional(),
})

export class StoresController extends ApplicationController {
  async index() {
    const stores = await Store.order('id', 'asc')
    const activeProducts = await Product.where({ status: 'active' }).order(
      'id',
      'asc',
    )

    const productsByStore = new Map<number, Product[]>()

    for (const product of activeProducts) {
      const list = productsByStore.get(product.storeId) ?? []
      list.push(product)
      productsByStore.set(product.storeId, list)
    }

    const entries = stores.map((store) => {
      const list = productsByStore.get(store.id) ?? []

      return {
        store,
        productCount: list.length,
        samples: list.slice(0, 3),
      }
    })

    return this.render(StoresIndex, {
      entries,
      adminOpen: isAdminOpen(this.c.env),
    })
  }

  async show() {
    const store = await Store.findBySlug(this.params.slug)
    const { category: categorySlug } = await this.params.parse(filterSchema)
    const categories = await Category.where({ storeId: store.id }).order(
      'name',
      'asc',
    )

    const activeCategory = categorySlug
      ? (categories.find((cat) => cat.slug === categorySlug) ?? null)
      : null

    let query = Product.activeForStore(store.id)

    if (activeCategory) {
      query = query.where({ categoryId: activeCategory.id })
    } else if (categorySlug) {
      throw new RecordNotFound('Category', categorySlug)
    }

    const [products, cart] = await Promise.all([
      query.order('id', 'asc').include('category'),
      loadStoreCart(this.c, store),
    ])

    return this.render(StoresShow, {
      store,
      categories,
      activeCategory,
      products,
      cartCount: cart.itemCount,
      adminOpen: isAdminOpen(this.c.env),
    })
  }
}
