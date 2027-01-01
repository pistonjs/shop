import { readCartToken } from '../../lib/cart_cookie.js'

export class ProductsController extends ApplicationController {
  async show() {
    const slug = this.params.slug
    const store = await StoreProfile.current()

    const product = await Product.active()
      .where({ slug: this.params.productSlug })
      .include('category')
      .first()

    if (!product) {
      throw new RecordNotFound('Product', this.params.productSlug)
    }

    const cart = await Cart.loadOpen(readCartToken(this.c, Store.current().id))

    return this.render(ProductsShow, {
      store,
      slug,
      product,
      cartCount: cart.itemCount,
      quantityForm: this.form(new CartQuantityForm({ quantity: 1 })),
    })
  }
}
