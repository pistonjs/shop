import { type Child } from 'hono/jsx'

export function ShopPage({
  title,
  children,
  signedIn,
}: {
  title: string
  children: Child
  signedIn?: boolean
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
              <AccountLinks signedIn={signedIn} />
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
