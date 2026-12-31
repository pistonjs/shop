import * as z from 'zod'
import { cancelOrderAndReturnStock } from '../../lib/checkout.js'
import { orderStatusSchema } from '../../lib/validation.js'

const updateOrderStatusSchema = z.object({
  status: orderStatusSchema,
})

export class AdminOrdersController extends AdminController {
  async index() {
    const store = await Store.findBySlug(this.params.store)
    const orders = await Order.where({ storeId: store.id })
      .order('createdAt', 'desc')
      .order('id', 'desc')
      .include('items')

    return this.render(AdminOrdersIndex, { store, orders })
  }

  async show() {
    const store = await Store.findBySlug(this.params.store)
    const order = await Order.where({ storeId: store.id })
      .include('items')
      .find(this.params.id)

    return this.render(AdminOrdersShow, { store, order, items: order.items })
  }

  async update() {
    const store = await Store.findBySlug(this.params.store)
    const order = await Order.where({ storeId: store.id })
      .include('items')
      .find(this.params.id)

    const { status } = await this.params.parse(updateOrderStatusSchema)

    if (order.status === 'cancelled' && status !== 'cancelled') {
      return this.render(
        AdminOrdersShow,
        {
          store,
          order,
          items: order.items,
          errorMessage:
            'Cancelled orders cannot be reopened because stock was already returned.',
        },
        { status: 422 },
      )
    }

    if (status === 'cancelled') {
      await cancelOrderAndReturnStock(order)
    } else if (status !== order.status) {
      await order.update({ status })
    }

    return this.redirect(
      pathTo(AdminOrdersController, 'show', store.slug, order.id),
    )
  }
}
