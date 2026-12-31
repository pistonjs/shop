import { loadStoreCart } from '../../lib/cart_store.js'

export class OrdersController extends ApplicationController {
  async show() {
    this.c.header('Cache-Control', 'private, no-store')
    this.c.header('Referrer-Policy', 'no-referrer')

    const store = await Store.findBySlug(this.params.slug)
    const order = await Order.where({
      storeId: store.id,
      token: this.params.token,
    }).first()

    if (!order) throw new RecordNotFound('Order', this.params.token)

    const [items, cart] = await Promise.all([
      OrderItem.where({ orderId: order.id }).order('id').include('product'),
      loadStoreCart(this.c, store),
    ])

    return this.render(OrdersShow, {
      store,
      order,
      items,
      cartCount: cart.itemCount,
    })
  }
}
