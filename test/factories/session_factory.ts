export const SessionFactory = factory(Session, async ({ values }) => ({
  userId: values.userId ?? (await UserFactory.create()).id,
  token: crypto.randomUUID(),
}))
