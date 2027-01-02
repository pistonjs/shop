import { expect, test } from 'vitest'
import { signIn } from '../support/sign_in.js'

test('changing the password replaces every session of this user', async () => {
  const user = await UserFactory.create()
  const browser = await signIn(user)
  const otherBrowser = await signIn(user)
  const anotherUser = await signIn(await UserFactory.create())

  const response = await browser.patch('/password', {
    currentPassword: 'sample password',
    password: 'a new password',
  })

  assertRedirect(response, '/account?password=changed', 303)
  expect(response.headers.get('cache-control')).toBe('no-store')

  expect(await (await user.reload()).password.matches('a new password')).toBe(
    true,
  )

  expect(await Session.where({ userId: user.id }).count()).toBe(1)
  expect((await browser.json.get('/password')).status).toBe(401)

  const cookie = response.headers
    .getSetCookie()
    .map((value) => value.split(';')[0])
    .join('; ')
  const account = await request.get(
    '/account?password=changed',
    {},
    { headers: { cookie } },
  )
  expect(account.status).toBe(200)
  expect(account.headers.get('cache-control')).toBe('no-store')
  expect(await account.text()).toContain(
    'Your password has been changed. Other browsers have been signed out.',
  )

  const password = await anotherUser.get('/password')
  expect(password.status).toBe(200)
  expect(password.headers.get('cache-control')).toBe('no-store')
  const page = await password.text()
  expect(page).toMatch(
    /autocomplete="new-password"[^>]*minlength="8"[^>]*aria-describedby="[^"]*new-password-hint"/i,
  )
  expect(page).toContain(
    'id="new-password-hint">Use at least 8 characters.</p>',
  )
  expect((await otherBrowser.json.get('/password')).status).toBe(401)
})

test('the form explains a wrong current password', async () => {
  const browser = await signIn(await UserFactory.create())

  const response = await browser.patch('/password', {
    currentPassword: 'wrong',
    password: 'a new password',
  })

  await assertInvalid(
    response,
    'currentPassword',
    'The current password is wrong.',
  )
})

test('the model checks the new password', async () => {
  const browser = await signIn(await UserFactory.create())

  const response = await browser.patch('/password', {
    currentPassword: 'sample password',
    password: 'short',
  })

  await assertInvalid(response, 'password')
  expect(await response.text()).toMatch(
    /aria-describedby="[^"]*new-password-hint[^"]*error[^"]*"/,
  )
  expect(await Session.count()).toBe(1)
})
