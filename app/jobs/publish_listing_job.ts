export class PublishListingJob extends ApplicationJob {
  async perform(): Promise<void> {
    const listing = await Store.current().listingSnapshot()
    if (listing) await StoreListing.upsertForStore(listing)
  }
}
