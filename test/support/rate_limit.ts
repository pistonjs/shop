import { expect } from 'vitest'

/**
 * Sends requests until one is refused. The local rate limiter starts a new
 * count at each minute of the clock, so a test that crosses one gets extra
 * attempts.
 */
export async function requestUntilLimited(
  limit: number,
  send: () => Promise<Response>,
): Promise<Response> {
  for (let allowed = 0; allowed <= limit * 2; allowed++) {
    const response = await send()
    if (response.status !== 429) continue

    expect(allowed).toBeGreaterThanOrEqual(limit)
    return response
  }

  throw new Error(`No request was refused after ${limit * 2 + 1} attempts.`)
}
