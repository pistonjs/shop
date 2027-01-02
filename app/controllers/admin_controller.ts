export abstract class AdminController extends ApplicationController {
  static ownerOnly: boolean = false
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
      isOwner: this.#membership?.role === 'owner',
    }
  }

  private static async requireMembership(
    controller: AdminController,
  ): Promise<void> {
    const membership = await Membership.where({
      userId: controller.user.id,
      objectId: Store.current().id,
    }).first()

    if (!membership) throw new RouteNotFound()

    const type = controller.constructor as typeof AdminController
    if (type.ownerOnly && membership.role !== 'owner') {
      throw new StoreOwnerRequired()
    }

    controller.#membership = membership
    controller.c.header('Cache-Control', 'no-store')
  }
}
