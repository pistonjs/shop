import { expect, test } from 'vitest'

test('a visitor can sign up and gets a session', async () => {
  expect((await request.get('/sign-up')).status).toBe(200)

  const response = await request.post('/sign-up', {
    email: 'Ada@Example.com',
    password: 'sample password',
  })

  assertRedirect(response, '/', 303)
  const user = await User.where({ email: 'ada@example.com' }).first()

  if (!user) throw new Error('Sign-up did not create the user.')

  expect(await Session.where({ userId: user.id }).count()).toBe(1)
  expect(response.headers.get('set-cookie')).not.toBeNull()
})

test('the form explains a taken email', async () => {
  const user = await UserFactory.create()

  const response = await request.post('/sign-up', {
    email: user.email.toUpperCase(),
    password: 'sample password',
  })

  await assertInvalid(response, 'email')
  expect(await Session.count()).toBe(0)
})

test('sign-up keeps the same-site destination on the page and after submission', async () => {
  const query = new URLSearchParams({ return_to: '/invitations/5' })
  const page = await request.get(`/sign-up?${query}`)
  expect(decodeURIComponent(await page.text())).toMatch(
    /href="\/sign-in\?return_to=[^"]*\/invitations\/5"/,
  )

  assertRedirect(
    await request.post(`/sign-up?${query}`, {
      email: 'ada@example.com',
      password: 'sample password',
    }),
    '/invitations/5',
    303,
  )
})

test.each([
  'https://elsewhere.invalid/',
  '//elsewhere.invalid/',
  '/\\elsewhere.invalid/',
  'javascript:alert(1)',
])('sign-up refuses the off-site destination "%s"', async (destination) => {
  const query = new URLSearchParams({ return_to: destination })
  const page = await request.get(`/sign-up?${query}`)
  expect(await page.text()).not.toContain('return_to')

  assertRedirect(
    await request.post(`/sign-up?${query}`, {
      email: 'ada@example.com',
      password: 'sample password',
    }),
    '/',
    303,
  )
})
