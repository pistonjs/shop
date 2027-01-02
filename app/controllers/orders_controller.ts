import { readCartToken } from '../../lib/cart_cookie.js'

export class OrdersController extends ApplicationController {
  async show() {
    this.c.header('Cache-Control', 'private, no-store')
    this.c.header('Referrer-Policy', 'no-referrer')

    const slug = this.params.slug
    const store = await StoreProfile.current()
    const order = await Order.where({ token: this.params.token }).first()

    if (!order) throw new RecordNotFound('Order', this.params.token)

    const [items, cart] = await Promise.all([
      OrderItem.where({ orderId: order.id }).order('id').include('product'),
      Cart.loadOpen(readCartToken(this.c, Store.current().id)),
    ])

    return this.render(OrdersShow, {
      store,
      slug,
      order,
      items,
      cartCount: cart.itemCount,
    })
  }
}
