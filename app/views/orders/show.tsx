import { formatPrice } from '../../../lib/money.js'

export function OrdersShow({
  store,
  order,
  items,
  productById,
  cartCount,
  adminOpen,
}: {
  store: Store
  order: Order
  items: readonly OrderItem[]
  productById: ReadonlyMap<number, Product>
  cartCount: number
  adminOpen: boolean
}) {
  return (
    <StoreShell store={store} cartCount={cartCount} adminOpen={adminOpen}>
      <title>
        Order {order.orderNumber} | {store.name}
      </title>

      <h1>Order {order.orderNumber}</h1>

      <div class="notice" role="note">
        This is a demo order. No payment was taken and nothing will ship. Keep
        this page address to check the order status later.
      </div>

      <dl
        class="spec-list"
        style={{
          marginTop: 0,
          marginBottom: '2rem',
          borderTop: 'none',
          paddingTop: 0,
        }}
      >
        <dt>Status</dt>
        <dd>
          <span class="status-badge">{order.status}</span>
        </dd>
        <dt>Name</dt>
        <dd>{order.customerName}</dd>
        <dt>Email</dt>
        <dd>{order.customerEmail}</dd>
        <dt>Shipping address</dt>
        <dd style={{ whiteSpace: 'pre-line' }}>{order.shippingAddress}</dd>
      </dl>

      <h2>Items</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th class="num">Unit price</th>
              <th class="num">Quantity</th>
              <th class="num">Line total</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const product =
                item.productId !== null
                  ? productById.get(item.productId)
                  : undefined

              return (
                <tr key={item.id}>
                  <td>
                    <div class="cell-item">
                      {product && (
                        <div class="swatch-thumb-sm">
                          <PatternSwatch
                            pattern={product}
                            swatchId={`order-${item.id}`}
                            decorative
                          />
                        </div>
                      )}
                      <span>{item.productName}</span>
                    </div>
                  </td>
                  <td class="num">
                    {formatPrice(item.unitPrice, order.currency)}
                  </td>
                  <td class="num">{item.quantity}</td>
                  <td class="num">
                    {formatPrice(item.lineTotal, order.currency)}
                  </td>
                </tr>
              )
            })}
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

      <p style={{ marginTop: '1.75rem' }}>
        <a
          class="btn btn-primary"
          href={pathTo(StoresController, 'show', store.slug)}
        >
          Back to {store.name}
        </a>
      </p>
    </StoreShell>
  )
}
