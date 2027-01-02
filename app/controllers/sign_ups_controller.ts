import { isSampleEmail } from '../../lib/sample_stores.js'

export class SignUpsController extends ApplicationController {
  static skipBefore: Before<SignUpsController> = [
    [AuthenticatedController.requireUser, { only: ['new', 'create'] }],
  ]

  static before: Before<SignUpsController> = [
    [AuthenticatedController.limitAttempts, { only: ['create'] }],
  ]

  new() {
    return this.render(SignUpPage, {
      form: this.form(User),
      returnTo: this.returnTo,
    })
  }

  async create() {
    const input = await this.params.permit(User, 'email', 'password')

    // The seeds create these accounts. Nobody else may own the sample stores.
    if (isSampleEmail(input.email)) {
      throw new InvalidInput({
        email: ['This email is reserved for a sample account.'],
      })
    }

    const user = await User.create(input)

    await Session.start(user, this.cookies)

    return this.redirect(this.returnTo)
  }
}
