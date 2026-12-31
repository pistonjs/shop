import { formatPrice } from '../../../lib/money.js'
import { MOTIF_LABELS, sanitizePatternSettings } from '../../../lib/patterns.js'

export function ProductsShow({
  store,
  product,
  cartCount,
  adminOpen,
  errorMessage,
  submittedQuantity,
}: {
  store: Store
  product: Product & { category: Category | null }
  cartCount: number
  adminOpen: boolean
  errorMessage?: string
  submittedQuantity?: string
}) {
  const safePattern = sanitizePatternSettings(product)
  const storePath = pathTo(StoresController, 'show', store.slug)

  return (
    <StoreShell store={store} cartCount={cartCount} adminOpen={adminOpen} bleed>
      <title>
        {product.name} — {store.name}
      </title>

      <div class="product-detail-bleed">
        <div class="product-detail-swatch">
          <PatternSwatch
            pattern={product}
            swatchId={`detail-${product.id}`}
            label={`${product.name}, ${MOTIF_LABELS[safePattern.motif]} repeating pattern`}
          />
        </div>

        <div class="product-detail-info">
          <p class="muted">
            <a href={storePath}>{store.name}</a>
            {product.category && (
              <>
                {' / '}
                <a
                  href={`${storePath}?category=${encodeURIComponent(product.category.slug)}`}
                >
                  {product.category.name}
                </a>
              </>
            )}
          </p>

          <h1>{product.name}</h1>

          <p class="product-detail-price">
            {formatPrice(product.price, store.currency)}
          </p>

          <p class="product-detail-description">{product.description}</p>

          {errorMessage && (
            <p class="alert-error" role="alert">
              {errorMessage}
            </p>
          )}

          {product.stock > 0 ? (
            <form
              action={pathTo(CartItemsController, 'create', store.slug)}
              method="post"
              class="form-row-inline"
            >
              <input
                type="hidden"
                name="productId"
                value={String(product.id)}
              />
              <div class="field">
                <label for="add_quantity">Quantity</label>
                <input
                  id="add_quantity"
                  class="qty-input"
                  name="quantity"
                  type="number"
                  min={1}
                  max={Math.min(99, product.stock)}
                  value={submittedQuantity ?? '1'}
                  required
                />
              </div>
              <button class="btn btn-primary" type="submit">
                Add to cart
              </button>
            </form>
          ) : (
            <div class="notice" role="status">
              This item is currently out of stock.{' '}
              <a href={storePath}>Browse other items</a>.
            </div>
          )}

          <dl class="spec-list">
            <dt>Availability</dt>
            <dd>
              {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
            </dd>
            <dt>Motif</dt>
            <dd>{MOTIF_LABELS[safePattern.motif]}</dd>
            <dt>Repeat scale</dt>
            <dd>{safePattern.scale} units</dd>
            <dt>Rotation</dt>
            <dd>{safePattern.rotation} degrees</dd>
          </dl>
        </div>
      </div>
    </StoreShell>
  )
}
