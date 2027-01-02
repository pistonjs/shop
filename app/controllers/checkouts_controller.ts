import { clearCartToken, readCartToken } from '../../lib/cart_cookie.js'

export class CheckoutsController extends StorefrontController {
  static before: Before<CheckoutsController> = [
    [StorefrontController.limitShopping, { only: ['create'] }],
  ]

  async new() {
    const store = await StoreProfile.current()
    const cart = await Cart.loadOpen(readCartToken(this.c, Store.current().id))

    return this.render(CheckoutsNew, {
      store,
      slug: this.params.slug,
      cart,
      form: this.form(CheckoutForm),
    })
  }

  async create() {
    const slug = this.params.slug
    const storeId = Store.current().id
    const cartToken = readCartToken(this.c, storeId)
    const checkout = await this.params.parse(CheckoutForm)
    let order: Order
    try {
      order = await Order.place(cartToken, slug, checkout)
    } catch (error) {
      if (!this.wantsHtml || !(error instanceof InvalidInput)) throw error

      return this.render(
        CheckoutsNew,
        {
          store: await StoreProfile.current(),
          slug,
          cart: await Cart.loadOpen(cartToken),
          form: this.form(CheckoutForm, error),
        },
        { status: 422 },
      )
    }

    clearCartToken(this.c, storeId)

    return this.redirect(pathTo(OrdersController, 'show', slug, order.token))
  }
}
