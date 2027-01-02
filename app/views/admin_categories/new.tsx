export function AdminCategoriesNew({
  store,
  slug,
  isOwner,
  form,
}: {
  store: StoreProfile
  slug: string
  isOwner: boolean
  form: Form<Category>
}) {
  return (
    <AdminShell store={store} slug={slug} isOwner={isOwner} active="categories">
      <title>New category | {store.name} admin</title>
      <h1>New category</h1>
      <AdminCategoriesForm
        store={store}
        slug={slug}
        form={form}
        action={pathTo(AdminCategoriesController, 'create', slug)}
      />
    </AdminShell>
  )
}
