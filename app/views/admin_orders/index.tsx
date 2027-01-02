import { formatPrice } from '../../../lib/money.js'

export function AdminOrdersIndex({
  store,
  slug,
  isOwner,
  orders,
}: {
  store: StoreProfile
  slug: string
  isOwner: boolean
  orders: readonly (Order & { items: readonly OrderItem[] })[]
}) {
  return (
    <AdminShell store={store} slug={slug} isOwner={isOwner} active="orders">
      <title>Orders | {store.name} admin</title>

      <div class="admin-header-bar">
        <h1>Orders</h1>
        <span class="muted">
          {orders.length} {orders.length === 1 ? 'order' : 'orders'}
        </span>
      </div>

      {orders.length === 0 ? (
        <div class="empty-state">
          <h2>No orders yet</h2>
          <p class="muted">
            Orders placed in {store.name} will appear here. Visit the storefront
            to place a demo order.
          </p>
          <p>
            <a
              class="btn btn-primary"
              href={pathTo(StoresController, 'show', slug)}
            >
              View storefront
            </a>
          </p>
        </div>
      ) : (
        <div class="table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Status</th>
                <th>Customer</th>
                <th class="num wide-only">Items</th>
                <th class="num">Total</th>
                <th class="wide-only">Created</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td>
                    <a
                      class="mono"
                      href={pathTo(
                        AdminOrdersController,
                        'show',
                        slug,
                        order.id,
                      )}
                    >
                      {order.orderNumber}
                    </a>
                  </td>
                  <td>
                    <span class="status-badge">{order.status}</span>
                  </td>
                  <td>
                    <div>{order.customerName}</div>
                    <div class="muted wide-only">{order.customerEmail}</div>
                  </td>
                  <td class="num wide-only">
                    {order.items.reduce((sum, item) => sum + item.quantity, 0)}
                  </td>
                  <td class="num">
                    {formatPrice(order.totalPrice, order.currency)}
                  </td>
                  <td class="muted wide-only">
                    {order.createdAt.toISOString().slice(0, 10)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminShell>
  )
}
