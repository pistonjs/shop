export class ApplicationController extends AuthenticatedController {
  static layout: typeof Controller.layout = ApplicationLayout
  static errorPage: typeof Controller.errorPage = ErrorPage
}
