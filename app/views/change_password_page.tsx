export function ChangePasswordPage({
  form,
}: {
  form: Form<ChangePasswordForm>
}) {
  return (
    <ShopPage title="Change password" signedIn>
      <form method="post" class="form-stack">
        <input type="hidden" name="_method" value="PATCH" />
        <p class="field-error" role="alert" {...form.error('base')} />
        <div class="field">
          <label {...form.label('currentPassword')}>Current password</label>
          <input
            {...form.input('currentPassword')}
            autocomplete="current-password"
          />
          <p
            {...form.error('currentPassword')}
            class="field-error"
            role="alert"
          />
        </div>
        <div class="field">
          <label {...form.label('password')}>New password</label>
          <input {...form.input('password')} autocomplete="new-password" />
          <p {...form.error('password')} class="field-error" role="alert" />
        </div>
        <div>
          <button class="btn btn-primary" type="submit">
            Change password
          </button>
        </div>
      </form>
    </ShopPage>
  )
}
