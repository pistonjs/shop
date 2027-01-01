import { type Child } from 'hono/jsx'
import { type StoreView } from '../models/store_profile.js'
import { storeTheme } from '../../lib/color.js'

export function StoreShell({
  store,
  cartCount,
  bleed = false,
  children,
}: {
  store: StoreView
  cartCount: number
  bleed?: boolean
  children: Child
}) {
  const themeStyle = storeTheme(store.accentColor)

  return (
    <div style={themeStyle}>
      <header class="site-header">
        <div class="container site-header-inner">
          <a
            class="brand-link"
            href={pathTo(StoresController, 'show', store.slug)}
          >
            {store.name}
          </a>
          <nav class="header-nav" aria-label={`${store.name} navigation`}>
            <a href={pathTo(StoresController, 'show', store.slug)}>Catalog</a>
            <a href={pathTo(CartsController, 'show', store.slug)}>
              Cart ({cartCount})
            </a>
            <a href="/">All stores</a>
          </nav>
        </div>
      </header>
      {bleed ? (
        <main id="main-content">{children}</main>
      ) : (
        <main id="main-content" class="container page-main">
          {children}
        </main>
      )}
    </div>
  )
}
