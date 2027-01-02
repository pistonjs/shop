import { authPath } from '../../lib/auth_destination.js'

export function SignUpPage({
  form,
  returnTo,
}: {
  returnTo: string
  form: Form<User>
}) {
  const password = form.input('password')

  return (
    <ShopPage title="Sign up">
      <form method="post" class="form-stack">
        <p class="alert-error" role="alert" {...form.error('base')} />
        <div class="field">
          <label {...form.label('email')}>Email</label>
          <input {...form.input('email')} autocomplete="username" />
          <p {...form.error('email')} class="field-error" role="alert" />
        </div>
        <div class="field">
          <label {...form.label('password')}>Password</label>
          <input
            {...password}
            autocomplete="new-password"
            minLength={8}
            aria-describedby={[
              'new-password-hint',
              password['aria-describedby'],
            ]
              .filter(Boolean)
              .join(' ')}
          />
          <p class="field-hint" id="new-password-hint">
            Use at least 8 characters.
          </p>
          <p {...form.error('password')} class="field-error" role="alert" />
        </div>
        <div>
          <button class="btn btn-primary" type="submit">
            Sign up
          </button>
        </div>
      </form>
      <p class="auth-switch">
        Already have an account?{' '}
        <a href={authPath(pathTo(SessionsController, 'new'), returnTo)}>
          Sign in
        </a>
        .
      </p>
    </ShopPage>
  )
}
