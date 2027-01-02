export class StoreOwnerRequired extends ApplicationError {
  static override readonly status = 403

  constructor() {
    super('Only the store owner can open this page.')
  }
}
