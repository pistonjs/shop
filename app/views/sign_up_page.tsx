import { authPath } from '../../lib/auth_destination.js'

export function SignUpPage({
  form,
  returnTo,
}: {
  returnTo: string | undefined
  form: Form<User>
}) {
  return (
    <ShopPage title="Sign up">
      <form method="post" class="form-stack">
        <p class="field-error" role="alert" {...form.error('base')} />
        <div class="field">
          <label {...form.label('email')}>Email</label>
          <input {...form.input('email')} autocomplete="username" />
          <p {...form.error('email')} class="field-error" role="alert" />
        </div>
        <div class="field">
          <label {...form.label('password')}>Password</label>
          <input {...form.input('password')} autocomplete="new-password" />
          <p {...form.error('password')} class="field-error" role="alert" />
        </div>
        <div>
          <button class="btn btn-primary" type="submit">
            Sign up
          </button>
        </div>
      </form>
      <p>
        <a href={authPath(pathTo(SessionsController, 'new'), returnTo)}>
          Sign in
        </a>
      </p>
    </ShopPage>
  )
}
