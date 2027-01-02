export class AccountStoresController extends ApplicationController {
  new(): Promise<Response> {
    return this.render(NewStorePage, { form: this.form(NewStoreForm) })
  }

  async create(): Promise<Response> {
    const input = await this.params.parse(NewStoreForm)
    await this.user.openStore(input)

    return this.redirect(pathTo(AdminProductsController, 'index', input.slug))
  }
}
