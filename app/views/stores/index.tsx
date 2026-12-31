import {
  accessibleLinkColor,
  buttonTextColor,
  sanitizeHexColor,
} from '../../../lib/color.js'

interface StoreEntry {
  readonly store: Store
  readonly productCount: number
  readonly samples: readonly Product[]
}

export function StoresIndex({
  entries,
  adminOpen,
}: {
  entries: readonly StoreEntry[]
  adminOpen: boolean
}) {
  return (
    <>
      <title>Piston shop</title>
      <header class="site-header">
        <div class="container site-header-inner">
          <a class="brand-link" href="/">
            Piston shop
          </a>
          <span class="muted">Demo storefront platform</span>
        </div>
      </header>
      <main id="main-content" class="container page-main">
        <section class="platform-intro">
          <h1>Independent pattern shops</h1>
          <p>
            Choose a store to browse its catalog and place a demo order. No
            payment is taken and nothing ships.
          </p>
        </section>

        {entries.length === 0 ? (
          <div class="empty-state">
            <h2>No stores yet</h2>
            <p class="muted">
              Run the database seeds to create the sample stores and products.
            </p>
          </div>
        ) : (
          <div class="stores-list">
            {entries.map(({ store, productCount, samples }) => {
              const accent = sanitizeHexColor(store.accentColor, '#141413')
              const themeStyle = {
                '--accent': accent,
                '--accent-ink': buttonTextColor(accent),
                '--accent-link': accessibleLinkColor(accent),
              }

              return (
                <article key={store.id} class="store-entry" style={themeStyle}>
                  <a
                    href={pathTo(StoresController, 'show', store.slug)}
                    aria-label={`Open ${store.name}`}
                  >
                    <div class="store-strip">
                      {samples.map((product) => (
                        <PatternSwatch
                          key={product.id}
                          pattern={product}
                          swatchId={`home-${store.id}-${product.id}`}
                          decorative
                        />
                      ))}
                    </div>
                  </a>
                  <div class="store-entry-body">
                    <h2>{store.name}</h2>
                    <p class="muted">{store.tagline}</p>
                    <p class="muted">
                      {productCount}{' '}
                      {productCount === 1 ? 'product' : 'products'} in{' '}
                      {store.currency}
                    </p>
                    <div class="store-entry-actions">
                      <a
                        class="btn btn-primary"
                        href={pathTo(StoresController, 'show', store.slug)}
                      >
                        Open {store.name}
                      </a>
                      {adminOpen && (
                        <a
                          href={pathTo(
                            AdminOrdersController,
                            'index',
                            store.slug,
                          )}
                        >
                          Manage store
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </main>
    </>
  )
}
