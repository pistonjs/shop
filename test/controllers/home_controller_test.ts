import { expect, test } from 'vitest'

test('GET / renders the home page', async () => {
  const response = await request.get('/')
  const page = await response.text()

  expect(response.status).toBe(200)
  expect(response.headers.get('content-type')).toBe(
    'text/html; charset=UTF-8',
  )
  expect(page).toContain('<h1>Welcome to Piston</h1>')
  expect(page).toContain('https://piston-henna.vercel.app/docs')
})
