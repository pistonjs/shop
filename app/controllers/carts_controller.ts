import { readCartToken } from '../../lib/cart_cookie.js'

export class CartsController extends ApplicationController {
  async show() {
    const store = await StoreProfile.forSlug(this.params.slug)
    const cart = await Cart.loadOpen(readCartToken(this.c, store.objectId))

    return this.render(CartsShow, {
      store,
      cart,
    })
  }
}
