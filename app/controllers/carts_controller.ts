import { isAdminOpen } from '../../lib/admin_gate.js'
import { loadStoreCart } from '../../lib/cart_store.js'

export class CartsController extends ApplicationController {
  async show() {
    const store = await Store.findBySlug(this.params.slug)
    const cart = await loadStoreCart(this.c, store)

    return this.render(CartsShow, {
      store,
      cart,
      adminOpen: isAdminOpen(this.c.env),
    })
  }
}
