import { signIn } from './sign_in.js'

export async function signInAsOwner(store: { id: string }) {
  const user = await UserFactory.create()
  await MembershipFactory.create({
    objectId: store.id,
    userId: user.id,
    role: 'owner',
  })
  return signIn(user)
}
