import * as z from 'zod'
import { isAdminOpen } from '../../lib/admin_gate.js'
import { readCartToken } from '../../lib/cart_cookie.js'

const filterSchema = z.object({
  category: z.string().trim().optional(),
})

export class StoresController extends ApplicationController {
  async index() {
    const addresses = new Map<string, string>()
    for await (const store of Store.all()) {
      addresses.set(store.id, store.lookup.slug)
    }

    const summaries = await StoreListing.order('id', 'asc')
    const listings = summaries.flatMap((listing) => {
      const slug = addresses.get(listing.objectId)
      return slug === undefined ? [] : [{ listing, slug }]
    })

    return this.render(StoresIndex, {
      listings,
      adminOpen: isAdminOpen(this.c.env),
    })
  }

  async show() {
    const slug = this.params.slug
    const store = await StoreProfile.current()
    const { category: categorySlug } = await this.params.parse(filterSchema)
    const categories = await Category.order('name', 'asc')

    const activeCategory = categorySlug
      ? (categories.find((cat) => cat.slug === categorySlug) ?? null)
      : null

    let query = Product.active()

    if (activeCategory) {
      query = query.where({ categoryId: activeCategory.id })
    } else if (categorySlug) {
      throw new RecordNotFound('Category', categorySlug)
    }

    const [products, cart] = await Promise.all([
      query.order('id', 'asc').include('category'),
      Cart.loadOpen(readCartToken(this.c, Store.current().id)),
    ])

    return this.render(StoresShow, {
      store,
      slug,
      categories,
      activeCategory,
      products,
      cartCount: cart.itemCount,
    })
  }
}
