export class AdminSettingsController extends AdminController {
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
    const profile = await StoreProfile.current()
    const currentSlug = this.params.store
    const { slug, ...settings } = await this.params.parse(StoreSettingsForm)

    if (slug !== currentSlug) {
      const handle = await Store.find(Store.current().id)
      try {
        await handle.rename({ slug })
      } catch (error) {
        if (
          !this.wantsHtml ||
          !(error instanceof RecordInvalid) ||
          !error.errors.slug
        ) {
          throw error
        }

        return this.render(
          AdminSettingsEdit,
          {
            store: profile,
            slug: currentSlug,
            form: this.form(StoreSettingsForm),
            slugError: error.errors.slug.join(' '),
          },
          { status: 422 },
        )
      }
    }

    await profile.update(settings)
    await PublishListingJob.later()

    return this.redirect(pathTo(AdminSettingsController, 'edit', slug))
  }
}
