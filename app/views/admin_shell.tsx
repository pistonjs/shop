import { type Child } from 'hono/jsx'
import { type StoreView } from '../models/store_profile.js'
import { storeTheme } from '../../lib/color.js'

type AdminSection = 'orders' | 'products' | 'categories' | 'settings'

export function AdminShell({
  store,
  active,
  children,
}: {
  store: StoreView
  active: AdminSection
  children: Child
}) {
  const themeStyle = storeTheme(store.accentColor)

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
