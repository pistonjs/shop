import { type TestClient } from '@pistonjs/cli/testing'

/** Returns a browser that is signed in as the user. */
export function signIn(user: User): Promise<TestClient> {
  return request.withCookies((cookies) => Session.start(user, cookies))
}
