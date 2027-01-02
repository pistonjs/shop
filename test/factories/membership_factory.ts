export const MembershipFactory = factory(Membership, async () => ({
  userId: (await UserFactory.create()).id,
  objectId: crypto.randomUUID(),
  role: 'staff' as const,
}))
