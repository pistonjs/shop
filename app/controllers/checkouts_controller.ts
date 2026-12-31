import { isAdminOpen } from '../../lib/admin_gate.js'
import { loadStoreCart } from '../../lib/cart_store.js'
import { placeOrder } from '../../lib/checkout.js'

export class CheckoutsController extends ApplicationController {
  async new() {
    const store = await Store.findBySlug(this.params.slug)
    const cart = await loadStoreCart(this.c, store)

    return this.render(CheckoutsNew, {
      store,
      cart,
      form: this.form(CheckoutForm),
      adminOpen: isAdminOpen(this.c.env),
    })
  }

  async create() {
    const store = await Store.findBySlug(this.params.slug)
    const cart = await loadStoreCart(this.c, store)
    const checkout = await this.params.parse(CheckoutForm)

    if (!cart.cart || cart.items.length === 0) {
      const error = new InvalidInput({
        base: ['Your cart is empty. Add an item before placing an order.'],
      })

      return this.render(
        CheckoutsNew,
        {
          store,
          cart,
          form: this.form(CheckoutForm, error),
          adminOpen: isAdminOpen(this.c.env),
        },
        { status: 422 },
      )
    }

    const result = await placeOrder({
      store,
      cart: cart.cart,
      items: cart.items,
      customerName: checkout.customerName,
      customerEmail: checkout.customerEmail,
      shippingAddress: checkout.shippingAddress,
    })

    if (!result.ok) {
      const refreshedCart = await loadStoreCart(this.c, store)
      const error = new InvalidInput({ base: [result.message] })

      return this.render(
        CheckoutsNew,
        {
          store,
          cart: refreshedCart,
          form: this.form(CheckoutForm, error),
          adminOpen: isAdminOpen(this.c.env),
        },
        { status: 422 },
      )
    }

    return this.redirect(
      pathTo(OrdersController, 'show', store.slug, result.order.token),
    )
  }
}
