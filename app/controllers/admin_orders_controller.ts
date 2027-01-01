import * as z from 'zod'
import { orderStatusSchema } from '../../lib/validation.js'

export class AdminOrdersController extends AdminController {
  async index() {
    const store = await StoreProfile.forSlug(this.params.store)
    const orders = await Order.order('createdAt', 'desc')
      .order('id', 'desc')
      .include('items')

    return this.render(AdminOrdersIndex, { store, orders })
  }

  async show() {
    const store = await StoreProfile.forSlug(this.params.store)
    const order = await Order.include('items').find(this.params.id)

    return this.render(AdminOrdersShow, { store, order, items: order.items })
  }

  async update() {
    const store = await StoreProfile.forSlug(this.params.store)
    const order = await Order.find(this.params.id)
    const { status } = await this.params.parse(
      z.object({ status: orderStatusSchema }),
    )

    const updated = await Store.get(store.objectId).updateOrderStatus(
      order.id,
      status,
    )

    if (!updated) {
      const cancelled = await Order.include('items').find(order.id)

      return this.render(
        AdminOrdersShow,
        {
          store,
          order: cancelled,
          items: cancelled.items,
          errorMessage:
            'Cancelled orders cannot be reopened because stock was already returned.',
        },
        { status: 422 },
      )
    }

    return this.redirect(
      pathTo(AdminOrdersController, 'show', store.slug, order.id),
    )
  }
}
