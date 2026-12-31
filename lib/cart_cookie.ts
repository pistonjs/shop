import { type Context } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'

const TOKEN_RE = /^[0-9a-f]{32,128}$/
const THIRTY_DAYS = 60 * 60 * 24 * 30

export function cartCookieName(storeId: number): string {
  return `piston_cart_${storeId}`
}

export function readCartToken(c: Context, storeId: number): string | undefined {
  const value = getCookie(c, cartCookieName(storeId))

  return value !== undefined && TOKEN_RE.test(value) ? value : undefined
}

export function writeCartToken(
  c: Context,
  storeId: number,
  token: string,
): void {
  const secure = new URL(c.req.url).protocol === 'https:'

  setCookie(c, cartCookieName(storeId), token, {
    httpOnly: true,
    sameSite: 'Lax',
    path: '/',
    secure,
    maxAge: THIRTY_DAYS,
  })
}

export function clearCartToken(c: Context, storeId: number): void {
  deleteCookie(c, cartCookieName(storeId), { path: '/' })
}
