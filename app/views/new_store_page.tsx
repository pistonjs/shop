export function NewStorePage({ form }: { form: Form<NewStoreForm> }) {
  const address = form.input('slug')

  return (
    <ShopPage title="Create a store" signedIn>
      <form
        class="form-stack"
        method="post"
        action={pathTo(AccountStoresController, 'create')}
      >
        <p {...form.error('base')} class="alert-error" role="alert" />
        <div class="field">
          <label {...form.label('name')}>Store name</label>
          <input {...form.input('name')} />
          <p {...form.error('name')} class="field-error" role="alert" />
        </div>
        <div class="field">
          <label {...form.label('slug')}>Store address</label>
          <input
            {...address}
            aria-describedby={[
              'store-address-hint',
              address['aria-describedby'],
            ]
              .filter(Boolean)
              .join(' ')}
          />
          <p class="field-hint" id="store-address-hint">
            Choose the part after /stores/. Use lowercase letters, numbers and
            hyphens.
          </p>
          <p {...form.error('slug')} class="field-error" role="alert" />
        </div>
        <div>
          <button class="btn btn-primary" type="submit">
            Create a store
          </button>
        </div>
      </form>
    </ShopPage>
  )
}
