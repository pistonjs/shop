export class CleanExpiredSessionsJob extends ApplicationJob {
  async perform(): Promise<void> {
    await Session.deleteExpired()
  }
}
