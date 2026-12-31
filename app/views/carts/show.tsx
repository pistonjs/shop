import { type LoadedCart } from '../../../lib/cart_store.js'
import { formatPrice } from '../../../lib/money.js'
import { MAX_CART_QUANTITY } from '../../../lib/validation.js'

export function CartsShow({
  store,
  cart,
  errorMessage,
}: {
  store: Store
  cart: LoadedCart
  errorMessage?: string
}) {
  const storePath = pathTo(StoresController, 'show', store.slug)

  return (
    <StoreShell store={store} cartCount={cart.itemCount}>
      <title>Cart | {store.name}</title>

      <h1>Cart</h1>

      {errorMessage && (
        <p class="alert-error" role="alert">
          {errorMessage}
        </p>
      )}

      {cart.items.length === 0 ? (
        <div class="empty-state">
          <h2>Your cart is empty</h2>
          <p class="muted">
            Add an item from the {store.name} catalog to begin an order.
          </p>
          <p>
            <a class="btn btn-primary" href={storePath}>
              Browse catalog
            </a>
          </p>
        </div>
      ) : (
        <>
          <div class="table-wrap">
            <table class="cart-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th class="num">Unit price</th>
                  <th>Quantity</th>
                  <th class="num">Line total</th>
                  <th>Remove</th>
                </tr>
              </thead>
              <tbody>
                {cart.items.map(({ item, product, lineTotal }) => (
                  <tr key={item.id}>
                    <td>
                      <div class="cell-item">
                        <div class="swatch-thumb">
                          <PatternSwatch
                            pattern={product}
                            swatchId={`cart-${item.id}`}
                            decorative
                          />
                        </div>
                        <div>
                          <a
                            href={pathTo(
                              ProductsController,
                              'show',
                              store.slug,
                              product.slug,
                            )}
                          >
                            {product.name}
                          </a>
                          <div class="muted">
                            {product.stock > 0
                              ? `${product.stock} in stock`
                              : 'Out of stock'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td class="num cart-unit-price">
                      {formatPrice(product.price, store.currency)}
                    </td>
                    <td>
                      <form
                        action={pathTo(
                          CartItemsController,
                          'update',
                          store.slug,
                          item.id,
                        )}
                        method="post"
                        class="actions-inline"
                      >
                        <input type="hidden" name="_method" value="PATCH" />
                        <label
                          class="visually-hidden"
                          for={`cart_item_qty_${item.id}`}
                        >
                          Quantity for {product.name}
                        </label>
                        <input
                          id={`cart_item_qty_${item.id}`}
                          class="qty-input"
                          name="quantity"
                          type="number"
                          min={1}
                          max={Math.max(
                            1,
                            Math.min(MAX_CART_QUANTITY, product.stock),
                          )}
                          value={String(item.quantity)}
                          required
                        />
                        <button class="btn btn-small" type="submit">
                          Update
                        </button>
                      </form>
                    </td>
                    <td class="num cart-line-total">
                      {formatPrice(lineTotal, store.currency)}
                    </td>
                    <td>
                      <form
                        action={pathTo(
                          CartItemsController,
                          'destroy',
                          store.slug,
                          item.id,
                        )}
                        method="post"
                      >
                        <input type="hidden" name="_method" value="DELETE" />
                        <button class="btn btn-small btn-danger" type="submit">
                          Remove
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div class="cart-summary">
            <div>
              <p class="muted">Subtotal</p>
              <h2>{formatPrice(cart.subtotal, store.currency)}</h2>
            </div>
            <div class="actions-inline">
              <a class="btn" href={storePath}>
                Continue browsing
              </a>
              <a
                class="btn btn-primary"
                href={pathTo(CheckoutsController, 'new', store.slug)}
              >
                Proceed to checkout
              </a>
            </div>
          </div>
        </>
      )}
    </StoreShell>
  )
}
