import * as z from 'zod'
import { readCartToken } from '../../lib/cart_cookie.js'

const filterSchema = z.object({
  category: z.string().trim().optional(),
})

const storeLookup = z.object({ slug: z.string() })

export class StoresController extends StorefrontController {
  async index() {
    const summaries = await StoreListing.where({
      productCount: { gt: 0 },
    })
      .order('createdAt', 'desc')
      .order('id', 'desc')
      .limit(50)
    const records =
      summaries.length === 0
        ? []
        : await RegisteredObject.where({
            objectClass: Store.name,
            state: 'ready',
            uuid: summaries.map(({ objectId }) => objectId),
          })
    const addresses = new Map(
      records.map(({ uuid, lookup }) => {
        const { slug } = storeLookup.parse(JSON.parse(lookup))
        return [uuid, slug]
      }),
    )
    const listings = summaries.flatMap((listing) => {
      const slug = addresses.get(listing.objectId)
      return slug === undefined ? [] : [{ listing, slug }]
    })

    this.c.header('Cache-Control', 'no-store')

    return this.render(StoresIndex, {
      listings,
      signedIn: (await this.findUser()) !== null,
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
