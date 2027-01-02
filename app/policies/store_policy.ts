export class StorePolicy extends ApplicationPolicy {
  /** Staff run the catalog and the orders. The owner also runs the store. */
  manage(membership: Membership): boolean {
    return membership.userId === this.user.id && membership.role === 'owner'
  }
}
