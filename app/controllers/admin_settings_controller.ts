export class AdminSettingsController extends AdminController {
  async edit() {
    const store = await Store.findBySlug(this.params.store)

    return this.render(AdminSettingsEdit, {
      store,
      form: this.form(store),
    })
  }

  async update() {
    const store = await Store.findBySlug(this.params.store)
    const input = await this.params.permit(
      store,
      'name',
      'slug',
      'tagline',
      'currency',
      'accentColor',
    )

    await store.update(input)

    return this.redirect(pathTo(AdminSettingsController, 'edit', store.slug))
  }
}
