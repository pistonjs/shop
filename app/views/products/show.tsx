import { type StoreView } from '../../models/store_profile.js'
import { formatPrice } from '../../../lib/money.js'
import { MOTIF_LABELS } from '../../../lib/patterns.js'
import { MAX_CART_QUANTITY } from '../../../lib/validation.js'

export function ProductsShow({
  store,
  product,
  cartCount,
  quantityForm,
}: {
  store: StoreView
  product: Product & { category: Category | null }
  cartCount: number
  quantityForm: Form<CartQuantityForm>
}) {
  const motifLabel = MOTIF_LABELS[product.patternMotif]
  const storePath = pathTo(StoresController, 'show', store.slug)

  return (
    <StoreShell store={store} cartCount={cartCount} bleed>
      <title>
        {product.name} | {store.name}
      </title>

      <div class="product-detail-bleed">
        <div class="product-detail-swatch">
          <PatternSwatch
            pattern={product}
            swatchId={`detail-${product.id}`}
            label={`${product.name}, ${motifLabel} repeating pattern`}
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

          {product.stock > 0 || quantityForm.errors('quantity').length > 0 ? (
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
                <label {...quantityForm.label('quantity')}>Quantity</label>
                <input
                  {...quantityForm.input('quantity')}
                  class="qty-input"
                  min={1}
                  max={Math.max(1, Math.min(MAX_CART_QUANTITY, product.stock))}
                  value={quantityForm.value('quantity') ?? '1'}
                  required
                />
                <p
                  {...quantityForm.error('quantity')}
                  class="field-error"
                  role="alert"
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
            <dt>Pattern</dt>
            <dd>{motifLabel}</dd>
          </dl>
        </div>
      </div>
    </StoreShell>
  )
}
