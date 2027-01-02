import { formatPrice } from '../../../lib/money.js'

export function OrdersShow({
  store,
  slug,
  order,
  items,
  cartCount,
}: {
  store: StoreProfile
  slug: string
  order: Order
  items: readonly (OrderItem & { product: Product | null })[]
  cartCount: number
}) {
  return (
    <StoreShell store={store} slug={slug} cartCount={cartCount}>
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
        <dt>Total</dt>
        <dd>{formatPrice(order.totalPrice, order.currency)}</dd>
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
            {items.map((item) => (
              <tr key={item.id}>
                <td>
                  <div class="cell-item">
                    {item.product && (
                      <div class="swatch-thumb-sm">
                        <PatternSwatch
                          pattern={item.product}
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

      <p style={{ marginTop: '1.75rem' }}>
        <a
          class="btn btn-primary"
          href={pathTo(StoresController, 'show', slug)}
        >
          Back to {store.name}
        </a>
      </p>
    </StoreShell>
  )
}
