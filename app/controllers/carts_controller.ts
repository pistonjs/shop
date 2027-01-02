import { readCartToken } from '../../lib/cart_cookie.js'

export class CartsController extends ApplicationController {
  async show() {
    const slug = this.params.slug
    const store = await StoreProfile.current()
    const cart = await Cart.loadOpen(readCartToken(this.c, Store.current().id))

    return this.render(CartsShow, {
      store,
      slug,
      cart,
    })
  }
}
