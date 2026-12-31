import { isAdminOpen } from '../../lib/admin_gate.js'
import { loadStoreCart } from '../../lib/cart_store.js'

export class OrdersController extends ApplicationController {
  async show() {
    const store = await Store.findBySlug(this.params.slug)

    const order = await Order.where({
      storeId: store.id,
      token: this.params.token,
    })
      .include('items')
      .first()

    if (!order) {
      throw new RecordNotFound('Order', this.params.token)
    }

    const productIds = order.items
      .map((item) => item.productId)
      .filter((id): id is number => id !== null)

    const [products, cart] = await Promise.all([
      productIds.length > 0
        ? Product.where({ id: productIds })
        : Promise.resolve([]),
      loadStoreCart(this.c, store),
    ])

    const productById = new Map(
      products.map((product) => [product.id, product]),
    )

    return this.render(OrdersShow, {
      store,
      order,
      items: order.items,
      productById,
      cartCount: cart.itemCount,
      adminOpen: isAdminOpen(this.c.env),
    })
  }
}
