export abstract class StorefrontController extends ApplicationController {
  static skipBefore: Before = [[AuthenticatedController.requireUser]]
}
