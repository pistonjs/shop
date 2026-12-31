import { type Child } from 'hono/jsx'
import {
  accessibleLinkColor,
  buttonTextColor,
  sanitizeHexColor,
} from '../../lib/color.js'

type AdminSection = 'orders' | 'products' | 'categories' | 'settings'

export function AdminShell({
  store,
  active,
  children,
}: {
  store: Store
  active: AdminSection
  children: Child
}) {
  const accent = sanitizeHexColor(store.accentColor, '#141413')
  const themeStyle = {
    '--accent': accent,
    '--accent-ink': buttonTextColor(accent),
    '--accent-link': accessibleLinkColor(accent),
  }

  return (
    <div style={themeStyle}>
      <div class="admin-banner" role="note">
        <div class="container">
          No sign-in is built yet. This admin area is open only in local
          development and returns 404 everywhere else.
        </div>
      </div>

      <header class="site-header">
        <div class="container site-header-inner">
          <a
            class="brand-link"
            href={pathTo(AdminOrdersController, 'index', store.slug)}
          >
            {store.name} admin
          </a>
          <nav class="header-nav" aria-label="Storefront links">
            <a href={pathTo(StoresController, 'show', store.slug)}>
              View storefront
            </a>
            <a href="/">All stores</a>
          </nav>
        </div>
      </header>

      <main id="main-content" class="container page-main">
        <nav class="admin-tabs" aria-label="Admin sections">
          <a
            class="admin-tab"
            href={pathTo(AdminOrdersController, 'index', store.slug)}
            aria-current={active === 'orders' ? 'page' : undefined}
          >
            Orders
          </a>
          <a
            class="admin-tab"
            href={pathTo(AdminProductsController, 'index', store.slug)}
            aria-current={active === 'products' ? 'page' : undefined}
          >
            Products
          </a>
          <a
            class="admin-tab"
            href={pathTo(AdminCategoriesController, 'index', store.slug)}
            aria-current={active === 'categories' ? 'page' : undefined}
          >
            Categories
          </a>
          <a
            class="admin-tab"
            href={pathTo(AdminSettingsController, 'edit', store.slug)}
            aria-current={active === 'settings' ? 'page' : undefined}
          >
            Store settings
          </a>
        </nav>

        {children}
      </main>
    </div>
  )
}
