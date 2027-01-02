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
  // One more per minute, for a request that the test sent before.
  const mostAllowed = (limit + 1) * 2

  for (let allowed = 0; allowed <= mostAllowed; allowed++) {
    const response = await send()
    if (response.status !== 429) continue

    expect(allowed).toBeGreaterThanOrEqual(limit)
    return response
  }

  throw new Error(`No request was refused after ${mostAllowed + 1} attempts.`)
}
