import { and, eq, ne } from 'drizzle-orm'
import * as z from 'zod'
import { cancelOrderAndReturnStock } from '../../lib/checkout.js'
import { orderStatusSchema } from '../../lib/validation.js'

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
    const order = await Order.where({ storeId: store.id }).find(this.params.id)
    const { status } = await this.params.parse(
      z.object({ status: orderStatusSchema }),
    )

    if (status === 'cancelled') {
      await cancelOrderAndReturnStock(order)
    } else {
      const { table } = Order
      const [updated] = await db()
        .update(table)
        .set({ status })
        .where(and(eq(table.id, order.id), ne(table.status, 'cancelled')))
        .returning({ id: table.id })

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
    }

    return this.redirect(
      pathTo(AdminOrdersController, 'show', store.slug, order.id),
    )
  }
}
