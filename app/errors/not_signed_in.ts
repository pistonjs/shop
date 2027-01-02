export class NotSignedIn extends ApplicationError {
  static status = 401

  constructor() {
    super('Sign in to continue.')
  }
}
