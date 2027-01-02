export const UserFactory = factory(User, ({ index }) => ({
  email: `user-${index}@example.com`,
  password: 'sample password',
}))
