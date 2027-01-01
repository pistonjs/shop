import { type StoreView } from '../../models/store_profile.js'

export function AdminCategoriesEdit({
  store,
  category,
  form,
}: {
  store: StoreView
  category: Category
  form: Form<Category>
}) {
  return (
    <AdminShell store={store} active="categories">
      <title>
        Edit {category.name} | {store.name} admin
      </title>
      <h1>Edit {category.name}</h1>
      <AdminCategoriesForm
        store={store}
        form={form}
        action={pathTo(
          AdminCategoriesController,
          'update',
          store.slug,
          category.id,
        )}
        method="PATCH"
      />
    </AdminShell>
  )
}
