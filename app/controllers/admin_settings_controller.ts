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

    const store = Store.current()
    await store.transaction(async () => {
      const profile = await StoreProfile.current()
      await profile.update(settings)

      // Rename last because the D1 write survives an object rollback.
      if (slug !== currentSlug) {
        const handle = await Store.find(store.id)
        await handle.rename({ slug })
      }
    })

    await PublishListingJob.later()

    return this.redirect(pathTo(AdminSettingsController, 'edit', slug))
  }
}
