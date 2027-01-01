import { type StoreView } from '../../models/store_profile.js'

export function AdminCategoriesForm({
  store,
  form,
  action,
  method,
}: {
  store: StoreView
  form: Form<Category>
  action: string
  method?: 'PATCH'
}) {
  return (
    <form action={action} method="post" class="form-stack">
      {method && <input type="hidden" name="_method" value={method} />}

      <div class="field">
        <label {...form.label('name')}>Name</label>
        <input {...form.input('name')} />
        <p {...form.error('name')} class="field-error" role="alert" />
      </div>

      <div class="field">
        <label {...form.label('slug')}>Slug</label>
        <input {...form.input('slug')} />
        <p class="field-hint">
          Lowercase letters, numbers and hyphens, unique inside {store.name}.
        </p>
        <p {...form.error('slug')} class="field-error" role="alert" />
      </div>

      <div class="actions-inline">
        <button class="btn btn-primary" type="submit">
          Save category
        </button>
        <a
          class="btn"
          href={pathTo(AdminCategoriesController, 'index', store.slug)}
        >
          Back to categories
        </a>
      </div>
    </form>
  )
}
