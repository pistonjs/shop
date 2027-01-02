// Pages require sign-in by default. Public pages extend StorefrontController.
export class ApplicationController extends AuthenticatedController {
  static layout: typeof Controller.layout = ApplicationLayout
  static errorPage: typeof Controller.errorPage = ErrorPage
}
