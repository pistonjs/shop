export abstract class AdminController extends ApplicationController {
  static before: Before = [[AdminController.requireMembership]]

  #membership?: Membership

  protected async adminPage(): Promise<{
    store: StoreProfile
    slug: string
    isOwner: boolean
  }> {
    return {
      store: await StoreProfile.current(),
      slug: this.params.store,
      isOwner: await this.allows(StorePolicy, 'manage', this.membership),
    }
  }

  private get membership(): Membership {
    if (!this.#membership) throw new RouteNotFound()

    return this.#membership
  }

  private static async requireMembership(
    controller: AdminController,
  ): Promise<void> {
    const membership = await Membership.where({
      userId: controller.user.id,
      objectId: Store.current().id,
    }).first()

    if (!membership) throw new RouteNotFound()

    controller.#membership = membership
  }

  /** Runs after requireMembership, which every admin page has. */
  protected static async requireOwner(
    controller: AdminController,
  ): Promise<void> {
    if (
      !(await controller.allows(StorePolicy, 'manage', controller.membership))
    )
      throw new StoreOwnerRequired()
  }
}
