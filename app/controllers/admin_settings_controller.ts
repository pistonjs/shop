export class AdminSettingsController extends AdminController {
  async edit() {
    const store = await StoreProfile.forSlug(this.params.store)

    return this.render(AdminSettingsEdit, {
      store,
      form: this.form(new StoreSettingsForm(store)),
    })
  }

  async update() {
    const profile = await StoreProfile.current()
    const currentSlug = this.params.store
    const input = await this.params.parse(StoreSettingsForm)

    if (input.slug !== currentSlug) {
      const handle = await Store.find(profile.objectId)
      try {
        await handle.rename({ slug: input.slug })
      } catch (error) {
        if (error instanceof RecordInvalid && error.errors.slug) {
          throw new InvalidInput({ slug: ['Already taken'] })
        }
        throw error
      }
    }

    await profile.update({
      name: input.name,
      tagline: input.tagline,
      currency: input.currency,
      accentColor: input.accentColor,
    })

    return this.redirect(pathTo(AdminSettingsController, 'edit', input.slug))
  }
}
