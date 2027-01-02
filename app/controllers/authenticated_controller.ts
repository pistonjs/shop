export class AuthenticatedController extends Controller {
  static before: Before = [[AuthenticatedController.requireUser]]

  #session?: Session | null
  #user: User | null = null

  /** The signed-in user. Use findUser() where signing in is optional. */
  get user(): User {
    if (!this.#user) throw new NotSignedIn()

    return this.#user
  }

  protected get returnTo(): string | undefined {
    const source = new URL(this.c.req.url)
    const value = this.c.req.query('return_to')
    const target = value ? URL.parse(value, source) : null

    if (
      target?.origin === source.origin &&
      target.protocol === source.protocol &&
      !target.username &&
      !target.password
    )
      return target.href
  }

  protected get session(): Session {
    if (!this.#session) throw new NotSignedIn()

    return this.#session
  }

  /** Loads the user on a page that can also be visited signed out. */
  async findUser(): Promise<User | null> {
    if (this.#session === undefined) {
      this.#session = await Session.current(this.cookies)
      this.#user = (await this.#session?.user) ?? null
    }

    return this.#user
  }

  static async requireUser(controller: AuthenticatedController): Promise<void> {
    if (!(await controller.findUser())) throw new NotSignedIn()
  }

  /** Stops a visitor after 10 attempts in a minute. */
  static async limitAttempts(controller: Controller): Promise<void> {
    const { c, visitorNetwork } = controller
    const { success } = await c.env.SIGN_IN_LIMIT.limit({ key: visitorNetwork })

    if (!success) throw new TooManyAttempts()
  }

  override rescue(error: unknown): Response | Promise<Response> {
    if (!(error instanceof NotSignedIn) || !this.wantsHtml)
      return super.rescue(error)

    if (this.c.req.method !== 'GET') return this.redirect('/sign-in')

    const { pathname, search } = new URL(this.c.req.url)
    const query = new URLSearchParams({ return_to: pathname + search })

    return this.redirect(`/sign-in?${query}`)
  }
}
