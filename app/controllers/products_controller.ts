import { loadStoreCart } from '../../lib/cart_store.js'

export class ProductsController extends ApplicationController {
  async show() {
    const store = await Store.findBySlug(this.params.slug)

    const product = await Product.activeForStore(store.id)
      .where({ slug: this.params.productSlug })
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
      quantityForm: this.form(CartQuantityForm),
    })
  }
}
