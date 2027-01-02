import {
  isSampleStoreSlug,
  reservedSampleSlugMessage,
} from '../../lib/sample_stores.js'

export class AdminSettingsController extends AdminController {
  static before: Before = [[AdminController.requireOwner]]

  async edit() {
    const page = await this.adminPage()

    return this.render(AdminSettingsEdit, {
      ...page,
      form: this.form(
        new StoreSettingsForm({ ...page.store.toJSON(), slug: page.slug }),
      ),
    })
  }

  async update() {
    const currentSlug = this.params.store
    const { slug, ...settings } = await this.params.parse(StoreSettingsForm)

    if (slug !== currentSlug) {
      if (isSampleStoreSlug(slug)) {
        throw new InvalidInput({ slug: [reservedSampleSlugMessage] })
      }
      if (isSampleStoreSlug(currentSlug)) {
        throw new InvalidInput({
          slug: ['The address of a sample store cannot change.'],
        })
      }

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
