export default schedule((every) => {
  every.hours(1).run(SampleStoresJob, { reset: false })
  every.day({ at: '04:00' }).run(SampleStoresJob, { reset: true })
  every.day({ at: '04:00' }).run(CleanExpiredSessionsJob)
})
