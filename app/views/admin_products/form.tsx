import { type StoreView } from '../../models/store_profile.js'
import { MOTIF_LABELS, PATTERN_MOTIFS } from '../../../lib/patterns.js'
import { PRODUCT_STATUSES } from '../../../lib/validation.js'

export function AdminProductsForm({
  store,
  categories,
  form,
  action,
  stockBefore,
  stockConflict,
}: {
  store: StoreView
  categories: readonly Category[]
  form: Form<Product>
  action: string
  stockBefore?: number
  stockConflict?: boolean | undefined
}) {
  return (
    <form action={action} method="post" class="form-stack">
      {stockBefore !== undefined && (
        <>
          <input type="hidden" name="_method" value="PATCH" />
          <input type="hidden" name="stockBefore" value={stockBefore} />
        </>
      )}

      <div class="form-grid-2">
        <div class="field">
          <label {...form.label('name')}>Name</label>
          <input {...form.input('name')} />
          <p {...form.error('name')} class="field-error" role="alert" />
        </div>

        <div class="field">
          <label {...form.label('slug')}>Slug</label>
          <input {...form.input('slug')} />
          <p {...form.error('slug')} class="field-error" role="alert" />
        </div>
      </div>

      <div class="form-grid-2">
        <div class="field">
          <label {...form.label('categoryId')}>Category</label>
          <select {...form.select('categoryId')}>
            <option {...form.option('categoryId', '')}>No category</option>
            {categories.map((category) => (
              <option
                key={category.id}
                {...form.option('categoryId', String(category.id))}
              >
                {category.name}
              </option>
            ))}
          </select>
          <p {...form.error('categoryId')} class="field-error" role="alert" />
        </div>

        <div class="field">
          <label {...form.label('status')}>Status</label>
          <select {...form.select('status')}>
            {PRODUCT_STATUSES.map((status) => (
              <option key={status} {...form.option('status', status)}>
                {status}
              </option>
            ))}
          </select>
          <p {...form.error('status')} class="field-error" role="alert" />
        </div>
      </div>

      <div class="field">
        <label {...form.label('description')}>Description</label>
        <textarea {...form.textarea('description')} rows={4} />
        <p {...form.error('description')} class="field-error" role="alert" />
      </div>

      <div class="form-grid-2">
        <div class="field">
          <label {...form.label('price')}>
            Price (smallest unit in {store.currency})
          </label>
          <input {...form.input('price')} />
          <p class="field-hint">For example, 4800 for 48.00.</p>
          <p {...form.error('price')} class="field-error" role="alert" />
        </div>

        <div class="field">
          <label {...form.label('stock')}>Stock</label>
          <input
            {...form.input('stock')}
            {...(stockConflict && { value: '' })}
          />
          <p {...form.error('stock')} class="field-error" role="alert" />
        </div>
      </div>

      <h2>Pattern settings</h2>

      <div class="field">
        <label {...form.label('patternMotif')}>Motif</label>
        <select {...form.select('patternMotif')}>
          {PATTERN_MOTIFS.map((motif) => (
            <option key={motif} {...form.option('patternMotif', motif)}>
              {MOTIF_LABELS[motif]}
            </option>
          ))}
        </select>
        <p {...form.error('patternMotif')} class="field-error" role="alert" />
      </div>

      <div class="form-grid-2">
        <div class="field">
          <label {...form.label('patternColor1')}>Colour 1 (ground)</label>
          <input {...form.input('patternColor1')} placeholder="#f2eadf" />
          <p
            {...form.error('patternColor1')}
            class="field-error"
            role="alert"
          />
        </div>

        <div class="field">
          <label {...form.label('patternColor2')}>Colour 2 (primary)</label>
          <input {...form.input('patternColor2')} placeholder="#b55d2c" />
          <p
            {...form.error('patternColor2')}
            class="field-error"
            role="alert"
          />
        </div>
      </div>

      <div class="form-grid-2">
        <div class="field">
          <label {...form.label('patternColor3')}>Colour 3 (optional)</label>
          <input {...form.input('patternColor3')} placeholder="#384745" />
          <p
            {...form.error('patternColor3')}
            class="field-error"
            role="alert"
          />
        </div>

        <div class="field">
          <label {...form.label('patternColor4')}>Colour 4 (optional)</label>
          <input {...form.input('patternColor4')} placeholder="#d9a441" />
          <p
            {...form.error('patternColor4')}
            class="field-error"
            role="alert"
          />
        </div>
      </div>

      <div class="form-grid-2">
        <div class="field">
          <label {...form.label('patternScale')}>
            Repeat scale (20 to 200)
          </label>
          <input {...form.input('patternScale')} />
          <p {...form.error('patternScale')} class="field-error" role="alert" />
        </div>

        <div class="field">
          <label {...form.label('patternRotation')}>
            Rotation in degrees (0 to 359)
          </label>
          <input {...form.input('patternRotation')} />
          <p
            {...form.error('patternRotation')}
            class="field-error"
            role="alert"
          />
        </div>
      </div>

      <div class="actions-inline">
        <button class="btn btn-primary" type="submit">
          Save product
        </button>
        <a
          class="btn"
          href={pathTo(AdminProductsController, 'index', store.slug)}
        >
          Back to products
        </a>
      </div>
    </form>
  )
}
