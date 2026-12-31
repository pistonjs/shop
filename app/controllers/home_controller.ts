export class HomeController extends ApplicationController {
  index() {
    return this.render(HomeIndex)
  }
}
