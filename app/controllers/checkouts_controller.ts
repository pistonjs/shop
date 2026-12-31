import { clearCartToken } from '../../lib/cart_cookie.js'
import {
  findStoreCart,
  loadStoreCart,
  type LoadedCart,
} from '../../lib/cart_store.js'
import { placeOrder } from '../../lib/checkout.js'

function checkoutError(
  cart: LoadedCart,
  store: Store,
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
    const store = await Store.findBySlug(this.params.slug)
    const cart = await loadStoreCart(this.c, store)

    return this.render(CheckoutsNew, {
      store,
      cart,
      form: this.form(CheckoutForm),
    })
  }

  async create() {
    const store = await Store.findBySlug(this.params.slug)
    const checkout = await this.params.parse(CheckoutForm)
    const cart = await findStoreCart(this.c, store.id)
    const order = cart
      ? await placeOrder({ storeId: store.id, cartId: cart.id, ...checkout })
      : null

    if (!order) {
      const currentStore = await store.reload()
      const refreshedCart = await loadStoreCart(this.c, currentStore)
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

    clearCartToken(this.c, store.id)

    return this.redirect(
      pathTo(OrdersController, 'show', store.slug, order.token),
    )
  }
}
