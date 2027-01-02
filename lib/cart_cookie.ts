import { type Context } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'

/** Thirty days, in seconds. */
export const cartLifetime = 60 * 60 * 24 * 30

function cartCookieName(storeId: string): string {
  return `piston_cart_${storeId}`
}

export function readCartToken(c: Context, storeId: string): string | undefined {
  return getCookie(c, cartCookieName(storeId))
}

export function writeCartToken(
  c: Context,
  storeId: string,
  token: string,
): void {
  const secure = new URL(c.req.url).protocol === 'https:'

  setCookie(c, cartCookieName(storeId), token, {
    httpOnly: true,
    sameSite: 'Lax',
    path: '/',
    secure,
    maxAge: cartLifetime,
  })
}

export function clearCartToken(c: Context, storeId: string): void {
  deleteCookie(c, cartCookieName(storeId), { path: '/' })
}
