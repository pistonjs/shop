import { type StoreView } from '../../models/store_profile.js'

export function AdminCategoriesNew({
  store,
  form,
}: {
  store: StoreView
  form: Form<Category>
}) {
  return (
    <AdminShell store={store} active="categories">
      <title>New category | {store.name} admin</title>
      <h1>New category</h1>
      <AdminCategoriesForm
        store={store}
        form={form}
        action={pathTo(AdminCategoriesController, 'create', store.slug)}
      />
    </AdminShell>
  )
}
