export function AdminProductsNew({
  store,
  slug,
  categories,
  form,
}: {
  store: StoreProfile
  slug: string
  categories: readonly Category[]
  form: Form<Product>
}) {
  return (
    <AdminShell store={store} slug={slug} active="products">
      <title>New product | {store.name} admin</title>

      <h1>New product</h1>
      <p class="muted">
        Save the product to preview its repeating pattern swatch.
      </p>

      <AdminProductsForm
        store={store}
        slug={slug}
        categories={categories}
        form={form}
        action={pathTo(AdminProductsController, 'create', slug)}
      />
    </AdminShell>
  )
}
