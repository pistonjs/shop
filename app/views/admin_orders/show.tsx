import { type StoreView } from '../../models/store_profile.js'
import { formatPrice } from '../../../lib/money.js'
import { ORDER_STATUSES } from '../../../lib/validation.js'

export function AdminOrdersShow({
  store,
  order,
  items,
  errorMessage,
}: {
  store: StoreView
  order: Order
  items: readonly OrderItem[]
  errorMessage?: string
}) {
  return (
    <AdminShell store={store} active="orders">
      <title>
        Order {order.orderNumber} | {store.name} admin
      </title>

      <div class="admin-header-bar">
        <div>
          <p class="muted" style={{ marginBottom: '0.25rem' }}>
            <a href={pathTo(AdminOrdersController, 'index', store.slug)}>
              All orders
            </a>
          </p>
          <h1>Order {order.orderNumber}</h1>
        </div>
        <span class="status-badge">{order.status}</span>
      </div>

      {errorMessage && (
        <p class="alert-error" role="alert">
          {errorMessage}
        </p>
      )}

      <div class="checkout-layout" style={{ marginBottom: '2rem' }}>
        <div>
          <h2>Customer</h2>
          <dl
            class="spec-list"
            style={{ marginTop: 0, borderTop: 'none', paddingTop: 0 }}
          >
            <dt>Name</dt>
            <dd>{order.customerName}</dd>
            <dt>Email</dt>
            <dd>{order.customerEmail}</dd>
            <dt>Shipping address</dt>
            <dd style={{ whiteSpace: 'pre-line' }}>{order.shippingAddress}</dd>
            <dt>Public page</dt>
            <dd>
              <a
                href={pathTo(OrdersController, 'show', store.slug, order.token)}
              >
                Open customer order page
              </a>
            </dd>
          </dl>
        </div>

        <div class="summary-box">
          <h2>Order status</h2>
          {order.status === 'cancelled' ? (
            <p class="muted" style={{ marginBottom: 0 }}>
              This order is cancelled and its stock has been returned.
            </p>
          ) : (
            <form
              action={pathTo(
                AdminOrdersController,
                'update',
                store.slug,
                order.id,
              )}
              method="post"
              class="form-stack"
            >
              <input type="hidden" name="_method" value="PATCH" />
              <div class="field">
                <label for="order_status">Status</label>
                <select id="order_status" name="status">
                  {ORDER_STATUSES.map((status) => (
                    <option
                      key={status}
                      value={status}
                      selected={order.status === status}
                    >
                      {status}
                    </option>
                  ))}
                </select>
                <p class="field-hint">
                  Cancelling an order returns all item quantities to product
                  stock.
                </p>
              </div>
              <div>
                <button class="btn btn-primary" type="submit">
                  Update status
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      <h2>Line items</h2>
      <div class="table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Product</th>
              <th class="num">Unit price</th>
              <th class="num">Quantity</th>
              <th class="num">Line total</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>{item.productName}</td>
                <td class="num">
                  {formatPrice(item.unitPrice, order.currency)}
                </td>
                <td class="num">{item.quantity}</td>
                <td class="num">
                  {formatPrice(item.lineTotal, order.currency)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th colSpan={3}>Total</th>
              <th class="num">
                {formatPrice(order.totalPrice, order.currency)}
              </th>
            </tr>
          </tfoot>
        </table>
      </div>
    </AdminShell>
  )
}
