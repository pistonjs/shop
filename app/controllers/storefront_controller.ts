export abstract class StorefrontController extends ApplicationController {
  static skipBefore: Before = [[AuthenticatedController.requireUser]]

  /** Stops a visitor after 30 cart or checkout submissions in a minute. */
  static async limitShopping(controller: Controller): Promise<void> {
    const { c, visitorNetwork } = controller
    const { success } = await c.env.SHOPPING_LIMIT.limit({
      key: visitorNetwork,
    })

    if (!success) throw new TooManyAttempts()
  }
}
