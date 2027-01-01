import { contrastRatio, storeTheme } from '../../../lib/color.js'
import { CURRENCIES } from '../../../lib/validation.js'

export function AdminSettingsEdit({
  store,
  slug,
  form,
  slugError,
}: {
  store: StoreProfile
  slug: string
  form: Form<StoreSettingsForm>
  slugError?: string
}) {
  const {
    '--accent': accent,
    '--accent-ink': ink,
    '--accent-link': link,
  } = storeTheme(store.accentColor)
  const ratio = contrastRatio(accent, ink).toFixed(1)
  const slugField = form.input('slug')
  const slugMessage = form.error('slug')
  const registryError = slugError
    ? ({ 'aria-invalid': 'true', 'aria-describedby': slugMessage.id } as const)
    : {}

  return (
    <AdminShell store={store} slug={slug} active="settings">
      <title>Store settings | {store.name} admin</title>

      <h1>Store settings</h1>

      <form
        action={pathTo(AdminSettingsController, 'update', slug)}
        method="post"
        class="form-stack"
      >
        <input type="hidden" name="_method" value="PATCH" />

        <div class="field">
          <label {...form.label('name')}>Store name</label>
          <input {...form.input('name')} />
          <p {...form.error('name')} class="field-error" role="alert" />
        </div>

        <div class="field">
          <label {...form.label('slug')}>URL slug</label>
          <input {...slugField} {...registryError} />
          <p class="field-hint">
            Changes the storefront address (/stores/slug) and admin address.
          </p>
          <p
            {...slugMessage}
            hidden={!slugError && slugMessage.hidden}
            class="field-error"
            role="alert"
          >
            {slugError ?? slugMessage.children}
          </p>
        </div>

        <div class="field">
          <label {...form.label('tagline')}>Tagline</label>
          <input {...form.input('tagline')} />
          <p {...form.error('tagline')} class="field-error" role="alert" />
        </div>

        <div class="form-grid-2">
          <div class="field">
            <label {...form.label('currency')}>Currency</label>
            <select {...form.select('currency')}>
              {CURRENCIES.map((currency) => (
                <option key={currency} {...form.option('currency', currency)}>
                  {currency}
                </option>
              ))}
            </select>
            <p {...form.error('currency')} class="field-error" role="alert" />
          </div>

          <div class="field">
            <label {...form.label('accentColor')}>Accent colour</label>
            <input {...form.input('accentColor')} placeholder="#1d4e4f" />
            <p class="field-hint">
              Button text switches between black and white for contrast
              (currently {ratio}:1, link colour {link}).
            </p>
            <p
              {...form.error('accentColor')}
              class="field-error"
              role="alert"
            />
          </div>
        </div>

        <div>
          <button class="btn btn-primary" type="submit">
            Save settings
          </button>
        </div>
      </form>
    </AdminShell>
  )
}
