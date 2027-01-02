if (import.meta.env.DEV) {
  await SampleStoresJob.now({})
}

await SampleStoresJob.seedAccounts()
