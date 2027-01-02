export class TooManyAttempts extends ApplicationError {
  static status = 429

  constructor() {
    super('Too many attempts. Try again in a minute.')
  }
}
