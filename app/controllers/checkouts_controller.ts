import { type LoadedCart } from '../models/cart.js'
import { type StoreView } from '../models/store_profile.js'
import { clearCartToken, readCartToken } from '../../lib/cart_cookie.js'

function checkoutError(
  cart: LoadedCart,
  store: StoreView,
  checkout: CheckoutForm,
): string {
  if (cart.items.length === 0) {
    return 'Your cart is empty. Add an item before placing an order.'
  }

  if (
    cart.subtotal !== checkout.totalPrice ||
    store.currency !== checkout.currency
  ) {
    return 'The price changed. Review the updated total before placing your order.'
  }

  for (const { item, product } of cart.items) {
    if (product.status !== 'active')
      return `${product.name} is no longer available.`
    if (product.stock === 0) return `${product.name} is out of stock.`
    if (product.stock < item.quantity) {
      return `${product.name} has only ${product.stock} left in stock.`
    }
  }

  return 'Your cart changed. Review your order and try again.'
}

export class CheckoutsController extends ApplicationController {
  async new() {
    const store = await StoreProfile.forSlug(this.params.slug)
    const cart = await Cart.loadOpen(readCartToken(this.c, store.objectId))

    return this.render(CheckoutsNew, {
      store,
      cart,
      form: this.form(CheckoutForm),
    })
  }

  async create() {
    const store = await StoreProfile.forSlug(this.params.slug)
    const checkout = await this.params.parse(CheckoutForm)
    const cart = await Cart.findByToken(readCartToken(this.c, store.objectId))
    const order = cart
      ? await Store.get(store.objectId).placeOrder({
          cartId: cart.id,
          slug: store.slug,
          ...checkout,
        })
      : null

    if (!order) {
      const currentStore = await StoreProfile.forSlug(this.params.slug)
      const refreshedCart = await Cart.loadOpen(
        readCartToken(this.c, currentStore.objectId),
      )
      const error = new InvalidInput({
        base: [checkoutError(refreshedCart, currentStore, checkout)],
      })
      if (!this.wantsHtml) throw error

      return this.render(
        CheckoutsNew,
        {
          store: currentStore,
          cart: refreshedCart,
          form: this.form(CheckoutForm, error),
        },
        { status: 422 },
      )
    }

    clearCartToken(this.c, store.objectId)

    return this.redirect(
      pathTo(OrdersController, 'show', store.slug, order.token),
    )
  }
}
