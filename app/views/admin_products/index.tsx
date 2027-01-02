import { formatPrice } from '../../../lib/money.js'

export function AdminProductsIndex({
  store,
  slug,
  isOwner,
  products,
}: {
  store: StoreProfile
  slug: string
  isOwner: boolean
  products: readonly (Product & { category: Category | null })[]
}) {
  return (
    <AdminShell store={store} slug={slug} isOwner={isOwner} active="products">
      <title>Products | {store.name} admin</title>

      <div class="admin-header-bar">
        <h1>Products</h1>
        <a
          class="btn btn-primary"
          href={pathTo(AdminProductsController, 'new', slug)}
        >
          New product
        </a>
      </div>

      {products.length === 0 ? (
        <div class="empty-state">
          <h2>No products yet</h2>
          <p class="muted">
            Your store appears on the home page once it has an active product.
          </p>
          <p>
            <a
              class="btn btn-primary"
              href={pathTo(AdminProductsController, 'new', slug)}
            >
              New product
            </a>
          </p>
        </div>
      ) : (
        <div class="table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th class="wide-only">Category</th>
                <th>Status</th>
                <th class="num wide-only">Price</th>
                <th class="num">Stock</th>
                <th class="wide-only">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td>
                    <div class="cell-item">
                      <div class="swatch-thumb-sm">
                        <PatternSwatch
                          pattern={product}
                          swatchId={`admin-prod-${product.id}`}
                          decorative
                        />
                      </div>
                      <div>
                        <a
                          href={pathTo(
                            AdminProductsController,
                            'edit',
                            slug,
                            product.id,
                          )}
                        >
                          {product.name}
                        </a>
                        <div class="muted mono wide-only">{product.slug}</div>
                      </div>
                    </div>
                  </td>
                  <td class="muted wide-only">
                    {product.category?.name ?? 'None'}
                  </td>
                  <td>
                    <span class="status-badge">{product.status}</span>
                  </td>
                  <td class="num wide-only">
                    {formatPrice(product.price, store.currency)}
                  </td>
                  <td class="num">{product.stock}</td>
                  <td class="wide-only">
                    <div class="actions-inline">
                      <a
                        class="btn btn-small"
                        href={pathTo(
                          AdminProductsController,
                          'edit',
                          slug,
                          product.id,
                        )}
                      >
                        Edit
                      </a>
                      {product.status === 'archived' ? (
                        <form
                          action={pathTo(
                            AdminProductsController,
                            'restore',
                            slug,
                            product.id,
                          )}
                          method="post"
                        >
                          <button class="btn btn-small" type="submit">
                            Restore
                          </button>
                        </form>
                      ) : (
                        <form
                          action={pathTo(
                            AdminProductsController,
                            'archive',
                            slug,
                            product.id,
                          )}
                          method="post"
                        >
                          <button
                            class="btn btn-small btn-danger"
                            type="submit"
                          >
                            Archive
                          </button>
                        </form>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminShell>
  )
}
