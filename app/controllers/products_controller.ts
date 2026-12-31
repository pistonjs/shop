import { isAdminOpen } from '../../lib/admin_gate.js'
import { loadStoreCart } from '../../lib/cart_store.js'

export class ProductsController extends ApplicationController {
  async show() {
    const store = await Store.findBySlug(this.params.slug)

    const product = await Product.where({
      storeId: store.id,
      slug: this.params.productSlug,
      status: 'active',
    })
      .include('category')
      .first()

    if (!product) {
      throw new RecordNotFound('Product', this.params.productSlug)
    }

    const cart = await loadStoreCart(this.c, store)

    return this.render(ProductsShow, {
      store,
      product,
      cartCount: cart.itemCount,
      adminOpen: isAdminOpen(this.c.env),
    })
  }
}
