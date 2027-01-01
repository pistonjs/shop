export class PublishListingJob extends ApplicationJob {
  static async forStore(objectId: string): Promise<void> {
    await enqueueJob({
      job: this.name,
      args: {},
      object: { class: Store.name, name: objectId },
    })
  }

  async perform(): Promise<void> {
    const profile = await StoreProfile.first()
    if (!profile) return

    const handle = await Store.find(profile.objectId)
    const active = Product.active()
    const [productCount, sampleProducts] = await Promise.all([
      active.count(),
      active.order('id', 'asc').limit(3),
    ])

    await StoreListing.upsertForStore({
      objectId: profile.objectId,
      slug: handle.lookup.slug,
      name: profile.name,
      tagline: profile.tagline,
      currency: profile.currency,
      accentColor: profile.accentColor,
      productCount,
      samples: sampleProducts.map((product) => ({
        id: product.id,
        patternMotif: product.patternMotif,
        patternColor1: product.patternColor1,
        patternColor2: product.patternColor2,
        patternColor3: product.patternColor3,
        patternColor4: product.patternColor4,
        patternScale: product.patternScale,
        patternRotation: product.patternRotation,
      })),
    })
  }
}
