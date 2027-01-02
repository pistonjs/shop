import { type Child } from 'hono/jsx'

export function ShopPage({
  title,
  children,
  signedIn,
  accountCurrent,
}: {
  title: string
  children: Child
  signedIn?: boolean
  accountCurrent?: boolean | undefined
}) {
  return (
    <>
      <title>{title} | Piston shop</title>
      <header class="site-header">
        <div class="container site-header-inner">
          <a class="brand-link" href="/">
            Piston shop
          </a>
          {signedIn !== undefined && (
            <nav class="header-nav" aria-label="Account">
              <AccountLinks signedIn={signedIn} current={accountCurrent} />
            </nav>
          )}
        </div>
      </header>
      <main id="main-content" class="container page-main">
        <h1>{title}</h1>
        {children}
      </main>
    </>
  )
}
