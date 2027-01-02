import { expect, test } from 'vitest'

test('the user saves a lowercase email and a hidden password', async () => {
  const user = await UserFactory.create({ email: 'Ada@Example.com' })

  expect(user.email).toBe('ada@example.com')
  expect(await user.password.matches('sample password')).toBe(true)
  expect(user.toJSON()).not.toHaveProperty('password')
})
