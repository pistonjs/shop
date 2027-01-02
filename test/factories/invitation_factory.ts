export const InvitationFactory = factory(Invitation, ({ index }) => ({
  objectId: crypto.randomUUID(),
  email: `invite-${index}@example.com`,
}))
