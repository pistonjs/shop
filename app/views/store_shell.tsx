import { type Child } from 'hono/jsx'
import {
  accessibleLinkColor,
  buttonTextColor,
  sanitizeHexColor,
} from '../../lib/color.js'

export function StoreShell({
  store,
  cartCount,
  adminOpen = false,
  bleed = false,
  children,
}: {
  store: Store
  cartCount: number
  adminOpen?: boolean
  bleed?: boolean
  children: Child
}) {
  const accent = sanitizeHexColor(store.accentColor, '#141413')
  const accentInk = buttonTextColor(accent)
  const accentLink = accessibleLinkColor(accent)

  const themeStyle = {
    '--accent': accent,
    '--accent-ink': accentInk,
    '--accent-link': accentLink,
  }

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
            {adminOpen && (
              <a href={pathTo(AdminOrdersController, 'index', store.slug)}>
                Admin
              </a>
            )}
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
