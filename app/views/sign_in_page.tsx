import { authPath } from '../../lib/auth_destination.js'

export function SignInPage({
  form,
  returnTo,
}: {
  returnTo: string
  form: Form<SignInForm>
}) {
  return (
    <ShopPage title="Sign in">
      <form method="post" class="form-stack">
        <p class="alert-error" role="alert" {...form.error('base')} />
        <div class="field">
          <label {...form.label('email')}>Email</label>
          <input {...form.input('email')} autocomplete="username" />
          <p {...form.error('email')} class="field-error" role="alert" />
        </div>
        <div class="field">
          <label {...form.label('password')}>Password</label>
          <input {...form.input('password')} autocomplete="current-password" />
          <p {...form.error('password')} class="field-error" role="alert" />
        </div>
        <div>
          <button class="btn btn-primary" type="submit">
            Sign in
          </button>
        </div>
      </form>
      <p class="auth-switch">
        New here?{' '}
        <a href={authPath(pathTo(SignUpsController, 'new'), returnTo)}>
          Sign up
        </a>
        .
      </p>
    </ShopPage>
  )
}
