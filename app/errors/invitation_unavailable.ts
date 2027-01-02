export class InvitationUnavailable extends ApplicationError {
  static override readonly status = 404

  constructor() {
    super(
      'This invitation has expired, was cancelled or has already been used.',
    )
  }
}
