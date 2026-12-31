export function AdminCategoriesNew({
  store,
  form,
}: {
  store: Store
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
