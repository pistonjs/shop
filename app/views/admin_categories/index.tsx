import { type StoreView } from '../../models/store_profile.js'

export function AdminCategoriesIndex({
  store,
  categories,
}: {
  store: StoreView
  categories: readonly (Category & { products: readonly Product[] })[]
}) {
  return (
    <AdminShell store={store} active="categories">
      <title>Categories | {store.name} admin</title>

      <div class="admin-header-bar">
        <h1>Categories</h1>
        <a
          class="btn btn-primary"
          href={pathTo(AdminCategoriesController, 'new', store.slug)}
        >
          New category
        </a>
      </div>

      {categories.length === 0 ? (
        <div class="empty-state">
          <h2>No categories yet</h2>
          <p class="muted">
            Create categories to group products on the storefront.
          </p>
          <p>
            <a
              class="btn btn-primary"
              href={pathTo(AdminCategoriesController, 'new', store.slug)}
            >
              New category
            </a>
          </p>
        </div>
      ) : (
        <div class="table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th class="wide-only">Slug</th>
                <th class="num">Products</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => (
                <tr key={category.id}>
                  <td>{category.name}</td>
                  <td class="mono muted wide-only">{category.slug}</td>
                  <td class="num">{category.products.length}</td>
                  <td>
                    <div class="actions-inline">
                      <a
                        class="btn btn-small"
                        href={pathTo(
                          AdminCategoriesController,
                          'edit',
                          store.slug,
                          category.id,
                        )}
                      >
                        Edit
                      </a>
                      <form
                        action={pathTo(
                          AdminCategoriesController,
                          'destroy',
                          store.slug,
                          category.id,
                        )}
                        method="post"
                      >
                        <input type="hidden" name="_method" value="DELETE" />
                        <button class="btn btn-small btn-danger" type="submit">
                          Delete
                        </button>
                      </form>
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
