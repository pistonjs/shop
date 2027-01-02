import { type LoadedCart } from '../../models/cart.js'
import { formatPrice } from '../../../lib/money.js'

export function CheckoutsNew({
  store,
  slug,
  cart,
  form,
}: {
  store: StoreProfile
  slug: string
  cart: LoadedCart
  form: Form<CheckoutForm>
}) {
  const baseErrors = [...form.errors('base')]
  if (form.errors('totalPrice').length || form.errors('currency').length) {
    baseErrors.push('Reload the page and try again.')
  }
  const storePath = pathTo(StoresController, 'show', slug)

  return (
    <StoreShell store={store} slug={slug} cartCount={cart.itemCount}>
      <title>Checkout | {store.name}</title>

      <h1>Checkout</h1>

      <div class="notice" role="note">
        This is a public demo shop. No payment is taken and nothing ships. Do
        not enter real personal details.
      </div>

      {baseErrors.length > 0 && (
        <div class="alert-error" role="alert">
          {baseErrors.map((message, idx) => (
            <p key={idx} style={{ margin: 0 }}>
              {message}
            </p>
          ))}
        </div>
      )}

      {cart.items.length === 0 ? (
        <div class="empty-state">
          <h2>Your cart is empty</h2>
          <p class="muted">
            Add at least one item from {store.name} before checking out.
          </p>
          <p>
            <a class="btn btn-primary" href={storePath}>
              Browse catalog
            </a>
          </p>
        </div>
      ) : (
        <div class="checkout-layout">
          <form
            action={pathTo(CheckoutsController, 'create', slug)}
            method="post"
            class="form-stack"
          >
            <input type="hidden" name="totalPrice" value={cart.subtotal} />
            <input type="hidden" name="currency" value={store.currency} />
            <h2>Shipping details</h2>

            <div class="field">
              <label {...form.label('customerName')}>Full name</label>
              <input {...form.input('customerName')} autocomplete="name" />
              <p
                {...form.error('customerName')}
                class="field-error"
                role="alert"
              />
            </div>

            <div class="field">
              <label {...form.label('customerEmail')}>Email address</label>
              <input {...form.input('customerEmail')} autocomplete="email" />
              <p
                {...form.error('customerEmail')}
                class="field-error"
                role="alert"
              />
            </div>

            <div class="field">
              <label {...form.label('shippingAddress')}>Shipping address</label>
              <textarea
                {...form.textarea('shippingAddress')}
                rows={4}
                autocomplete="street-address"
              />
              <p
                {...form.error('shippingAddress')}
                class="field-error"
                role="alert"
              />
            </div>

            <div class="actions-inline">
              <button class="btn btn-primary" type="submit">
                Place demo order
              </button>
              <a class="btn" href={pathTo(CartsController, 'show', slug)}>
                Return to cart
              </a>
            </div>
          </form>

          <aside class="summary-box" aria-label="Order summary">
            <h2>Order summary</h2>
            <table>
              <tbody>
                {cart.items.map(({ item, product, lineTotal }) => (
                  <tr key={item.id}>
                    <td>
                      <div class="cell-item">
                        <div class="swatch-thumb-sm">
                          <PatternSwatch
                            pattern={product}
                            swatchId={`checkout-${item.id}`}
                            decorative
                          />
                        </div>
                        <div>
                          <div>{product.name}</div>
                          <div class="muted">Qty {item.quantity}</div>
                        </div>
                      </div>
                    </td>
                    <td class="num">
                      {formatPrice(lineTotal, store.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th>Total</th>
                  <th class="num">
                    {formatPrice(cart.subtotal, store.currency)}
                  </th>
                </tr>
              </tfoot>
            </table>
          </aside>
        </div>
      )}
    </StoreShell>
  )
}
