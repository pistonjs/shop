import { readCartToken } from '../../lib/cart_cookie.js'

export class ProductsController extends ApplicationController {
  async show() {
    const store = await StoreProfile.forSlug(this.params.slug)

    const product = await Product.active()
      .where({ slug: this.params.productSlug })
      .include('category')
      .first()

    if (!product) {
      throw new RecordNotFound('Product', this.params.productSlug)
    }

    const cart = await Cart.loadOpen(readCartToken(this.c, store.objectId))

    return this.render(ProductsShow, {
      store,
      product,
      cartCount: cart.itemCount,
      quantityForm: this.form(CartQuantityForm),
    })
  }
}
