import { type StoreView } from '../../models/store_profile.js'
import { formatPrice } from '../../../lib/money.js'

const TILE_RHYTHM = [
  'product-tile product-tile--wide',
  'product-tile product-tile--medium',
  'product-tile',
  'product-tile',
  'product-tile',
  'product-tile product-tile--medium',
  'product-tile product-tile--wide',
  'product-tile product-tile--half',
  'product-tile product-tile--half',
] as const

export function StoresShow({
  store,
  categories,
  activeCategory,
  products,
  cartCount,
}: {
  store: StoreView
  categories: readonly Category[]
  activeCategory: Category | null
  products: readonly (Product & { category: Category | null })[]
  cartCount: number
}) {
  const storePath = pathTo(StoresController, 'show', store.slug)

  return (
    <StoreShell store={store} cartCount={cartCount}>
      <title>
        {activeCategory ? `${activeCategory.name} | ${store.name}` : store.name}
      </title>

      <section class="store-intro">
        <div>
          <h1>{activeCategory ? activeCategory.name : store.name}</h1>
          <p class="store-tagline">{store.tagline}</p>
        </div>
        <p class="muted">
          {products.length} {products.length === 1 ? 'item' : 'items'}
        </p>
      </section>

      {categories.length > 0 && (
        <nav class="category-nav" aria-label="Categories">
          <a
            class="category-link"
            href={storePath}
            aria-current={activeCategory === null ? 'page' : undefined}
          >
            All
          </a>
          {categories.map((category) => (
            <a
              key={category.id}
              class="category-link"
              href={`${storePath}?category=${encodeURIComponent(category.slug)}`}
              aria-current={
                activeCategory?.id === category.id ? 'page' : undefined
              }
            >
              {category.name}
            </a>
          ))}
        </nav>
      )}

      {products.length === 0 ? (
        <div class="empty-state">
          <h2>No products in this selection</h2>
          <p class="muted">
            {activeCategory
              ? `There are no active products in ${activeCategory.name} right now.`
              : `There are no active products in ${store.name} right now.`}
          </p>
          {activeCategory ? (
            <p>
              <a class="btn btn-primary" href={storePath}>
                View all products
              </a>
            </p>
          ) : (
            <p>
              <a href="/">Browse other stores</a>
            </p>
          )}
        </div>
      ) : (
        <div class="product-grid">
          {products.map((product, index) => (
            <article
              key={product.id}
              class={TILE_RHYTHM[index % TILE_RHYTHM.length]}
            >
              <a
                class="product-tile-link"
                href={pathTo(
                  ProductsController,
                  'show',
                  store.slug,
                  product.slug,
                )}
              >
                <div class="swatch-frame">
                  <PatternSwatch
                    pattern={product}
                    swatchId={`grid-${product.id}`}
                    decorative
                  />
                </div>
                <div class="product-meta">
                  <span class="product-title">{product.name}</span>
                  <span class="product-price">
                    {formatPrice(product.price, store.currency)}
                  </span>
                </div>
              </a>
              <div class="product-sub">
                <span>{product.category?.name ?? 'Uncategorized'}</span>
                <span>
                  {product.stock > 0
                    ? `${product.stock} in stock`
                    : 'Out of stock'}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </StoreShell>
  )
}
