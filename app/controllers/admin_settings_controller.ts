export class AdminSettingsController extends ApplicationController {
  async edit() {
    const store = await StoreProfile.current()
    const { store: slug } = this.params

    return this.render(AdminSettingsEdit, {
      store,
      slug,
      form: this.form(new StoreSettingsForm({ ...store.toJSON(), slug })),
    })
  }

  async update() {
    const currentSlug = this.params.store
    const { slug, ...settings } = await this.params.parse(StoreSettingsForm)

    if (slug !== currentSlug) {
      // Rename first to reject a taken slug before saving, even if the profile write later fails.
      const handle = await Store.find(Store.current().id)
      await handle.rename({ slug })
    }

    const profile = await StoreProfile.current()
    await profile.update(settings)
    await PublishListingJob.later()

    return this.redirect(pathTo(AdminSettingsController, 'edit', slug))
  }
}
