import { type StoreView } from '../../models/store_profile.js'

export function AdminProductsNew({
  store,
  categories,
  form,
}: {
  store: StoreView
  categories: readonly Category[]
  form: Form<Product>
}) {
  return (
    <AdminShell store={store} active="products">
      <title>New product | {store.name} admin</title>

      <h1>New product</h1>
      <p class="muted">
        Save the product to preview its repeating pattern swatch.
      </p>

      <AdminProductsForm
        store={store}
        categories={categories}
        form={form}
        action={pathTo(AdminProductsController, 'create', store.slug)}
      />
    </AdminShell>
  )
}
