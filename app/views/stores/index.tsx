import { storeTheme } from '../../../lib/color.js'

export function StoresIndex({
  listings,
  adminOpen,
}: {
  listings: readonly StoreListing[]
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

        {listings.length === 0 ? (
          <div class="empty-state">
            <h2>No stores yet</h2>
            <p class="muted">
              Run the database seeds to create the sample stores and products.
            </p>
          </div>
        ) : (
          <div class="stores-list">
            {listings.map((listing) => {
              const themeStyle = storeTheme(listing.accentColor)

              return (
                <article
                  key={listing.id}
                  class="store-entry"
                  style={themeStyle}
                >
                  <a
                    href={pathTo(StoresController, 'show', listing.slug)}
                    aria-label={`Open ${listing.name}`}
                  >
                    <div class="store-strip">
                      {listing.samples.map((pattern) => (
                        <PatternSwatch
                          key={pattern.id}
                          pattern={pattern}
                          swatchId={`home-${listing.id}-${pattern.id}`}
                          decorative
                        />
                      ))}
                    </div>
                  </a>
                  <div class="store-entry-body">
                    <h2>{listing.name}</h2>
                    <p class="muted">{listing.tagline}</p>
                    <p class="muted">
                      {listing.productCount}{' '}
                      {listing.productCount === 1 ? 'product' : 'products'} in{' '}
                      {listing.currency}
                    </p>
                    <div class="store-entry-actions">
                      <a
                        class="btn btn-primary"
                        href={pathTo(StoresController, 'show', listing.slug)}
                      >
                        Open {listing.name}
                      </a>
                      {adminOpen && (
                        <a
                          href={pathTo(
                            AdminOrdersController,
                            'index',
                            listing.slug,
                          )}
                        >
                          Manage {listing.name}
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
