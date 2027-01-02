export function AdminCategoriesEdit({
  store,
  slug,
  isOwner,
  category,
  form,
}: {
  store: StoreProfile
  slug: string
  isOwner: boolean
  category: Category
  form: Form<Category>
}) {
  return (
    <AdminShell store={store} slug={slug} isOwner={isOwner} active="categories">
      <title>
        Edit {category.name} | {store.name} admin
      </title>
      <h1>Edit {category.name}</h1>
      <AdminCategoriesForm
        store={store}
        slug={slug}
        form={form}
        action={pathTo(AdminCategoriesController, 'update', slug, category.id)}
        method="PATCH"
      />
    </AdminShell>
  )
}
