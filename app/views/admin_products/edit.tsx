export function AdminProductsEdit({
  store,
  slug,
  isOwner,
  product,
  categories,
  form,
  stockBefore,
  stockConflict,
}: {
  store: StoreProfile
  slug: string
  isOwner: boolean
  product: Product
  categories: readonly Category[]
  form: Form<Product>
  stockBefore: number
  stockConflict?: boolean | undefined
}) {
  return (
    <AdminShell store={store} slug={slug} isOwner={isOwner} active="products">
      <title>
        Edit {product.name} | {store.name} admin
      </title>

      <div class="admin-header-bar">
        <h1>Edit {product.name}</h1>
        <div class="actions-inline">
          {product.status === 'active' && (
            <a
              class="btn btn-small"
              href={pathTo(ProductsController, 'show', slug, product.slug)}
            >
              View in storefront
            </a>
          )}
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
          slug={slug}
          categories={categories}
          form={form}
          action={pathTo(AdminProductsController, 'update', slug, product.id)}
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
