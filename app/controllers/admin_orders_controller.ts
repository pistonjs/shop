import * as z from 'zod'
import { orderStatusSchema } from '../../lib/validation.js'

export class AdminOrdersController extends AdminController {
  async index() {
    const orders = await Order.order('createdAt', 'desc')
      .order('id', 'desc')
      .include('items')

    return this.render(AdminOrdersIndex, {
      ...(await this.adminPage()),
      orders,
    })
  }

  async show() {
    const order = await Order.include('items').find(this.params.id)

    return this.render(AdminOrdersShow, {
      ...(await this.adminPage()),
      order,
      items: order.items,
    })
  }

  async update() {
    const order = await Order.find(this.params.id)
    const { status } = await this.params.parse(
      z.object({ status: orderStatusSchema }),
    )

    const updated = await order.changeStatus(status)

    if (!updated) {
      const cancelled = await Order.include('items').find(order.id)

      return this.render(
        AdminOrdersShow,
        {
          ...(await this.adminPage()),
          order: cancelled,
          items: cancelled.items,
          errorMessage:
            'Cancelled orders cannot be reopened because stock was already returned.',
        },
        { status: 422 },
      )
    }

    return this.redirect(
      pathTo(AdminOrdersController, 'show', this.params.store, order.id),
    )
  }
}
