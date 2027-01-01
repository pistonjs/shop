import { type StoreView } from '../../models/store_profile.js'

export function AdminProductsEdit({
  store,
  product,
  categories,
  form,
  stockBefore,
  stockConflict,
}: {
  store: StoreView
  product: Product
  categories: readonly Category[]
  form: Form<Product>
  stockBefore: number
  stockConflict?: boolean | undefined
}) {
  return (
    <AdminShell store={store} active="products">
      <title>
        Edit {product.name} | {store.name} admin
      </title>

      <div class="admin-header-bar">
        <h1>Edit {product.name}</h1>
        <div class="actions-inline">
          {product.status === 'active' && (
            <a
              class="btn btn-small"
              href={pathTo(
                ProductsController,
                'show',
                store.slug,
                product.slug,
              )}
            >
              View in storefront
            </a>
          )}
          {product.status === 'archived' ? (
            <form
              action={pathTo(
                AdminProductsController,
                'restore',
                store.slug,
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
                store.slug,
                product.id,
              )}
              method="post"
            >
              <button class="btn btn-small btn-danger" type="submit">
                Archive
              </button>
            </form>
          )}
        </div>
      </div>

      <div class="admin-product-layout">
        <AdminProductsForm
          store={store}
          categories={categories}
          form={form}
          action={pathTo(
            AdminProductsController,
            'update',
            store.slug,
            product.id,
          )}
          stockBefore={stockBefore}
          stockConflict={stockConflict}
        />

        <aside aria-label="Saved pattern preview">
          <h2>Saved pattern preview</h2>
          <div class="swatch-preview">
            <PatternSwatch
              pattern={product}
              swatchId={`preview-${product.id}`}
              label={`Pattern preview for ${product.name}`}
            />
          </div>
          <p class="field-hint" style={{ marginTop: '0.75rem' }}>
            Save changes to update this preview.
          </p>
        </aside>
      </div>
    </AdminShell>
  )
}
